import { toast } from "@/lib/toast";
import { BgPattern, DrawElement } from "../types";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "";

export type ExportFormat = "png" | "jpg" | "svg" | "json";

export function downloadCanvas(
  canvas: HTMLCanvasElement | null,
  format: ExportFormat,
  title: string,
  elements: DrawElement[],
  bgPattern: BgPattern
) {
  if (!canvas) return;
  const safeName = title.replace(/\s+/g, "_");

  if (format === "png") {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${safeName}.png`;
    a.click();
    toast.success("PNG 이미지 다운로드가 완료되었습니다.");
  } else if (format === "jpg") {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/jpeg", 0.95);
    a.download = `${safeName}.jpg`;
    a.click();
    toast.success("JPEG 이미지 다운로드가 완료되었습니다.");
  } else if (format === "json") {
    const jsonStr = JSON.stringify(
      { title, elements, backgroundPattern: bgPattern, updatedAt: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON 백업 파일 다운로드가 완료되었습니다.");
  } else if (format === "svg") {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${safeName}.png`;
    a.click();
    toast.success("스케치 이미지 저장이 완료되었습니다.");
  }
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  try {
    canvas.toBlob(async (blob) => {
      if (!blob) throw new Error("이미지 데이터 변환 실패");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("스케치 이미지가 클립보드에 복사되었습니다.");
    });
  } catch {
    toast.error("클립보드 복사에 실패했습니다.");
  }
}

async function uploadToCloudinary(dataUrl: string): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) return dataUrl;

  try {
    const formData = new FormData();
    formData.append("file", dataUrl);
    formData.append("upload_preset", UPLOAD_PRESET);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (uploadRes.ok) {
      const uploadData = await uploadRes.json();
      if (uploadData.secure_url) {
        return uploadData.secure_url;
      }
    } else {
      console.warn("Cloudinary upload failed, falling back to data URL");
    }
  } catch (uploadErr) {
    console.warn("Cloudinary connection error:", uploadErr);
  }

  return dataUrl;
}

export async function saveDrawingToTodayDiary(params: {
  canvas: HTMLCanvasElement | null;
  title: string;
  customTitle?: string;
  customThumbnail?: string;
}): Promise<{ isNewDiary: boolean }> {
  const { canvas, title, customTitle, customThumbnail } = params;
  const pngDataUrl = customThumbnail || (canvas ? canvas.toDataURL("image/png", 0.95) : "");
  if (!pngDataUrl) {
    throw new Error("캔버스 이미지 데이터를 생성할 수 없습니다.");
  }

  const finalImageUrl = await uploadToCloudinary(pngDataUrl);
  const resolvedTitle = customTitle || title.trim() || "스케치";

  const diaryRes = await fetch("/api/diary/drawing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      imageUrl: finalImageUrl,
      title: resolvedTitle,
      content: `그림판에서 생성한 '${resolvedTitle}' 드로잉 그림입니다.`,
    }),
  });

  if (!diaryRes.ok) {
    const errorData = await diaryRes.json();
    throw new Error(errorData.error || "일기에 그림 추가 실패");
  }

  return diaryRes.json();
}
