export interface OcrCellInput {
  index: number;
  answerSide: "term" | "meaning";
  imageDataUrl: string;
}

interface ParsedDataUrl {
  mimeType: string;
  base64: string;
}

export class VocabOcrConfigError extends Error {
  code: string;
  constructor(message: string, code = "AI_NOT_CONFIGURED") {
    super(message);
    this.name = "VocabOcrConfigError";
    this.code = code;
  }
}

function parseDataUrl(dataUrl: string, fallbackMime = "image/png"): ParsedDataUrl | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: fallbackMime, base64: dataUrl };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGeminiVision(parts: Array<Record<string, unknown>>): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");

  const model = process.env.GEMINI_OCR_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini OCR 호출 실패 (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function callOpenAIVision(prompt: string, images: ParsedDataUrl[]): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY missing");

  const model = process.env.OPENAI_OCR_MODEL || "gpt-4o-mini";
  const content: Array<Record<string, unknown>> = [
    { type: "text", text: prompt },
    ...images.map((img) => ({
      type: "image_url",
      image_url: { url: `data:${img.mimeType};base64,${img.base64}` },
    })),
  ];

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenAI OCR 호출 실패 (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content || "";
}

function ensureProvider() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  if (!hasGemini && !hasOpenAI) {
    throw new VocabOcrConfigError(
      "서버에 GEMINI_API_KEY 또는 OPENAI_API_KEY가 설정되어 있지 않아 AI 손글씨 판독을 실행할 수 없습니다."
    );
  }
  return { hasGemini, hasOpenAI };
}

export async function runVocabCellsOcr(cells: OcrCellInput[]): Promise<{
  provider: "gemini" | "openai";
  answers: Record<string, string>;
}> {
  const { hasGemini } = ensureProvider();
  const parsedImages: ParsedDataUrl[] = [];
  const descriptors: string[] = [];
  const geminiParts: Array<Record<string, unknown>> = [];

  for (const cell of cells) {
    const parsed = parseDataUrl(cell.imageDataUrl);
    if (!parsed) continue;
    parsedImages.push(parsed);
    const langHint = cell.answerSide === "term" ? "영어 단어/숙어" : "한국어 뜻";
    descriptors.push(`이미지 ${parsedImages.length}: 번호 ${cell.index}번 (${langHint})`);
    geminiParts.push({ text: `[번호 ${cell.index}번 - ${langHint}]` });
    geminiParts.push({
      inline_data: { mime_type: parsed.mimeType, data: parsed.base64 },
    });
  }

  if (parsedImages.length === 0) {
    throw new Error("유효한 손글씨 이미지가 없습니다.");
  }

  const prompt = [
    "당신은 한국어/영어 손글씨 OCR 판독기입니다.",
    "각 번호 이미지에 사용자가 손글씨로 작성한 텍스트만 정확하게 읽어주세요.",
    "빈 이미지이거나 글씨가 없으면 빈 문자열 \"\"로 반환하세요.",
    "추측해서 단어를 만들어내지 말고 실제 적힌 글자만 읽으세요.",
    descriptors.join("\n"),
    '반드시 다음 JSON 형식으로만 응답하세요: { "answers": { "1": "판독결과", "2": "판독결과" } }',
  ].join("\n");

  const rawText = hasGemini
    ? await callGeminiVision([{ text: prompt }, ...geminiParts])
    : await callOpenAIVision(prompt, parsedImages);

  const parsedJson = extractJsonObject(rawText);
  const rawAnswers = (parsedJson?.answers || {}) as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawAnswers)) {
    answers[String(k)] = typeof v === "string" ? v.trim() : "";
  }

  return { provider: hasGemini ? "gemini" : "openai", answers };
}

export async function runVocabSheetOcr(params: {
  fileDataUrl: string;
  mimeType?: string;
  expectedCount?: number;
}): Promise<{
  provider: "gemini" | "openai";
  sheetCode: string | null;
  answers: Record<string, string>;
}> {
  const { hasGemini } = ensureProvider();
  const parsed = parseDataUrl(params.fileDataUrl, params.mimeType || "image/png");
  if (!parsed) {
    throw new Error("파일 형식을 읽을 수 없습니다.");
  }
  if (parsed.mimeType === "application/pdf" && !hasGemini) {
    throw new VocabOcrConfigError(
      "PDF 직접 판독에는 GEMINI_API_KEY가 필요합니다. 이미지(PNG/JPG)로 변환해 업로드하거나 GEMINI_API_KEY를 설정해 주세요.",
      "PDF_REQUIRES_GEMINI"
    );
  }

  const countHint = params.expectedCount
    ? `총 문항 수는 약 ${params.expectedCount}번까지 있습니다.`
    : "표에 적힌 모든 번호를 확인하세요.";

  const prompt = [
    "당신은 다온큐(DaonQ) 영어단어 워크시트 손글씨 채점 판독기입니다.",
    "업로드된 이미지는 '번호 | 문제 | 답안(빈칸)' 테이블 형식의 영단어 시험지입니다.",
    "1. 상단에 적힌 워크시트 코드(예: DQ-XXXXXX)가 보이면 sheetCode에 적으세요(없으면 null).",
    `2. ${countHint} 각 번호 행의 답안 칸에 사용자가 손글씨(또는 타이핑)로 채워 넣은 텍스트만 정확하게 읽어 answers에 매핑하세요.`,
    "3. 인쇄된 문제 칸의 텍스트는 읽지 말고, 오직 답안(빈칸) 열에 사용자가 직접 작성한 글씨만 읽으세요.",
    "4. 비어 있는 답안 칸은 빈 문자열 \"\"로 두세요.",
    '반드시 다음 JSON 형식으로만 응답하세요: { "sheetCode": "DQ-XXXXXX", "answers": { "1": "작성답안", "2": "작성답안" } }',
  ].join("\n");

  const rawText = hasGemini
    ? await callGeminiVision([
        { text: prompt },
        { inline_data: { mime_type: parsed.mimeType, data: parsed.base64 } },
      ])
    : await callOpenAIVision(prompt, [parsed]);

  const parsedJson = extractJsonObject(rawText);
  const sheetCode =
    typeof parsedJson?.sheetCode === "string" && parsedJson.sheetCode.trim()
      ? parsedJson.sheetCode.trim().toUpperCase()
      : null;
  const rawAnswers = (parsedJson?.answers || {}) as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawAnswers)) {
    answers[String(k)] = typeof v === "string" ? v.trim() : "";
  }

  return { provider: hasGemini ? "gemini" : "openai", sheetCode, answers };
}
