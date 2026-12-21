import type { VocabWorksheetItem } from "../types";

interface ExportWorksheetParams {
  setTitle: string;
  sheetCode: string;
  items: VocabWorksheetItem[];
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

/**
 * 굿노트·삼성노트 등 태블릿 필기 앱에서 바로 채울 수 있는 고해상도 PNG 워크시트를 생성해 다운로드합니다.
 * 상단에 고유 코드(DQ-XXXXXX)를 인쇄해 나중에 업로드 채점 시 자동 매칭합니다.
 */
export function downloadWorksheetAsPng({
  setTitle,
  sheetCode,
  items,
}: ExportWorksheetParams) {
  const scale = 2;
  const pageWidth = 1240;
  const marginX = 64;
  const headerHeight = 148;
  const tableHeaderHeight = 52;
  const rowHeight = 68;
  const footerHeight = 68;
  const pageHeight = headerHeight + tableHeaderHeight + items.length * rowHeight + footerHeight;

  const canvas = document.createElement("canvas");
  canvas.width = pageWidth * scale;
  canvas.height = pageHeight * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.scale(scale, scale);

  // 배경
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, pageWidth, pageHeight);

  // 헤더
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 30px Pretendard, 'Malgun Gothic', sans-serif";
  ctx.fillText(setTitle || "다온큐 영단어 빈칸 워크시트", marginX, 66);

  ctx.fillStyle = "#475569";
  ctx.font = "400 16px Pretendard, 'Malgun Gothic', sans-serif";
  ctx.fillText(
    "다온큐 (DaonQ) 영단어·숙어 시험지 — 빈칸에 답을 적고 이미지/PDF로 다시 업로드해 채점하세요.",
    marginX,
    102
  );

  // 우측 시트 코드 배지 (OCR 자동 인식 대상)
  const badgeW = 240;
  const badgeH = 68;
  const badgeX = pageWidth - marginX - badgeW;
  const badgeY = 38;
  ctx.fillStyle = "#f1f5f9";
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.fillStyle = "#475569";
  ctx.font = "600 12px Pretendard, 'Malgun Gothic', sans-serif";
  ctx.fillText("WORKSHEET CODE", badgeX + 18, badgeY + 24);
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 24px monospace";
  ctx.fillText(sheetCode, badgeX + 18, badgeY + 54);

  // 테이블 좌표
  const tableX = marginX;
  const tableY = headerHeight;
  const tableW = pageWidth - marginX * 2;
  const colNoW = 80;
  const colPromptW = Math.floor((tableW - colNoW) * 0.46);
  const colBlankW = tableW - colNoW - colPromptW;

  // 테이블 헤더
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(tableX, tableY, tableW, tableHeaderHeight);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tableX, tableY, tableW, tableHeaderHeight);

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 17px Pretendard, 'Malgun Gothic', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("번호", tableX + colNoW / 2, tableY + 32);
  ctx.textAlign = "left";
  ctx.fillText("문제 (영어 / 뜻)", tableX + colNoW + 20, tableY + 32);
  ctx.fillText("답안 (빈칸에 직접 작성)", tableX + colNoW + colPromptW + 20, tableY + 32);

  // 행
  items.forEach((item, idx) => {
    const ry = tableY + tableHeaderHeight + idx * rowHeight;
    ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    ctx.fillRect(tableX, ry, tableW, rowHeight);

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(tableX, ry, tableW, rowHeight);

    // 세로선
    ctx.beginPath();
    ctx.moveTo(tableX + colNoW, ry);
    ctx.lineTo(tableX + colNoW, ry + rowHeight);
    ctx.moveTo(tableX + colNoW + colPromptW, ry);
    ctx.lineTo(tableX + colNoW + colPromptW, ry + rowHeight);
    ctx.stroke();

    // 번호
    ctx.fillStyle = "#334155";
    ctx.font = "600 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(item.index), tableX + colNoW / 2, ry + 41);

    // 문제
    const promptText = item.promptSide === "term" ? item.term : item.meaning;
    const tagText = item.promptSide === "term" ? "[EN]" : "[KR]";
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    ctx.font = "600 12px monospace";
    ctx.fillText(tagText, tableX + colNoW + 16, ry + 26);

    ctx.fillStyle = "#0f172a";
    ctx.font = "600 20px Pretendard, 'Malgun Gothic', sans-serif";
    const wrapped = wrapText(ctx, promptText, colPromptW - 76);
    if (wrapped.length === 1) {
      ctx.fillText(wrapped[0], tableX + colNoW + 58, ry + 42);
    } else {
      ctx.fillText(wrapped[0], tableX + colNoW + 58, ry + 30);
      ctx.fillText(wrapped[1], tableX + colNoW + 58, ry + 54);
    }

    // 빈칸 안내선
    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 12px Pretendard, 'Malgun Gothic', sans-serif";
    ctx.fillText(
      item.promptSide === "term" ? "뜻 작성" : "영어 작성",
      tableX + colNoW + colPromptW + 16,
      ry + 22
    );
    ctx.strokeStyle = "#cbd5e1";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tableX + colNoW + colPromptW + 16, ry + rowHeight - 14);
    ctx.lineTo(tableX + colNoW + colPromptW + colBlankW - 16, ry + rowHeight - 14);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // 푸터
  ctx.fillStyle = "#64748b";
  ctx.font = "400 14px Pretendard, 'Malgun Gothic', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    `문항 수: ${items.length}개  |  코드: ${sheetCode}  |  Generated by 다온큐 (DaonQ)`,
    marginX,
    pageHeight - 28
  );

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${sheetCode}_${(setTitle || "vocab").replace(/[\\/:*?"<>|]/g, "-")}.png`;
  link.click();
}

/**
 * PDF로 저장(브라우저 인쇄 대화상자)용 깨끗한 A4 테이블 문서를 새 창에서 인쇄합니다.
 */
export function printWorksheetAsPdf({
  setTitle,
  sheetCode,
  items,
}: ExportWorksheetParams) {
  const esc = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const rowsHtml = items
    .map((item) => {
      const prompt = item.promptSide === "term" ? item.term : item.meaning;
      const hint = item.promptSide === "term" ? "뜻 작성" : "영어 작성";
      const tag = item.promptSide === "term" ? "EN" : "KR";
      return `
        <tr>
          <td class="num">${item.index}</td>
          <td class="prompt"><span class="tag">${tag}</span>${esc(prompt)}</td>
          <td class="blank"><span class="hint">${hint}</span></td>
        </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<title>${esc(sheetCode)} - ${esc(setTitle)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: "Pretendard", "Malgun Gothic", sans-serif; color: #0f172a; margin: 0; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { font-size: 20px; margin: 0 0 4px 0; }
  .sub { font-size: 11px; color: #475569; margin: 0; }
  .code { border: 1.5px solid #0f172a; padding: 6px 12px; background: #f8fafc; text-align: right; }
  .code-label { font-size: 9px; color: #64748b; display: block; letter-spacing: 0.05em; }
  .code-val { font-size: 16px; font-weight: 700; font-family: monospace; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #64748b; padding: 9px 10px; vertical-align: middle; }
  th { background: #e2e8f0; font-size: 12px; text-align: left; }
  tr { page-break-inside: avoid; }
  .num { width: 46px; text-align: center; font-family: monospace; font-weight: 600; font-size: 12px; }
  .prompt { width: 44%; font-size: 13px; font-weight: 600; word-break: break-word; }
  .tag { display: inline-block; font-size: 9px; font-family: monospace; color: #475569; border: 1px solid #cbd5e1; border-radius: 3px; padding: 1px 4px; margin-right: 6px; vertical-align: middle; }
  .blank { height: 34px; position: relative; }
  .hint { font-size: 9px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>${esc(setTitle)}</h1>
      <p class="sub">다온큐 (DaonQ) 영단어·숙어 빈칸 워크시트 · 채운 뒤 PDF 또는 이미지로 업로드하면 자동 채점됩니다.</p>
    </div>
    <div class="code">
      <span class="code-label">WORKSHEET CODE</span>
      <span class="code-val">${esc(sheetCode)}</span>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="text-align:center;">번호</th>
        <th>문제</th>
        <th>답안 (빈칸)</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) return;
  win.document.write(html);
  win.document.close();
}
