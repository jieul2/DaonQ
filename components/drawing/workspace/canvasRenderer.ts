import { BgPattern, DrawElement, Point } from "../types";

export const CANVAS_DARK_BG = "#1e293b";
export const CANVAS_LIGHT_BG = "#ffffff";
export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 3.0;
export const KEYBOARD_MIN_ZOOM = 0.4;

export function getDrawingStorageKey(email?: string | null): string {
  return email ? `daonq_drawing_autosave_${email}` : "daonq_drawing_autosave_guest";
}

function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgPattern: BgPattern
) {
  ctx.fillStyle = bgPattern === "dark" ? CANVAS_DARK_BG : CANVAS_LIGHT_BG;
  ctx.fillRect(0, 0, width, height);

  if (bgPattern === "grid") {
    ctx.strokeStyle = "rgba(100, 116, 139, 0.15)";
    ctx.lineWidth = 1;
    const step = 28;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  } else if (bgPattern === "dots") {
    ctx.fillStyle = "rgba(100, 116, 139, 0.3)";
    const step = 24;
    for (let x = step / 2; x < width; x += step) {
      for (let y = step / 2; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bgPattern === "ruled") {
    ctx.strokeStyle = "rgba(59, 130, 246, 0.15)";
    ctx.lineWidth = 1;
    const step = 32;
    ctx.beginPath();
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }
}

function drawSingleElement(
  ctx: CanvasRenderingContext2D,
  el: DrawElement,
  bgPattern: BgPattern
) {
  ctx.save();
  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.color;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = el.opacity;

  if (el.type === "pen" && el.points && el.points.length > 0) {
    ctx.beginPath();
    if (el.points.length === 1) {
      ctx.arc(el.points[0].x, el.points[0].y, el.strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(el.points[0].x, el.points[0].y);
      for (let i = 1; i < el.points.length - 1; i++) {
        const xc = (el.points[i].x + el.points[i + 1].x) / 2;
        const yc = (el.points[i].y + el.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(el.points[i].x, el.points[i].y, xc, yc);
      }
      ctx.lineTo(el.points[el.points.length - 1].x, el.points[el.points.length - 1].y);
      ctx.stroke();
    }
  } else if (el.type === "highlighter" && el.points && el.points.length > 0) {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = el.strokeWidth * 2.5;
    ctx.lineCap = "square";
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.stroke();
  } else if (el.type === "eraser" && el.points && el.points.length > 0) {
    ctx.strokeStyle = bgPattern === "dark" ? CANVAS_DARK_BG : CANVAS_LIGHT_BG;
    ctx.lineWidth = el.strokeWidth * 3.5;
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.stroke();
  } else if (el.type === "line" && el.startPoint && el.endPoint) {
    ctx.beginPath();
    ctx.moveTo(el.startPoint.x, el.startPoint.y);
    ctx.lineTo(el.endPoint.x, el.endPoint.y);
    ctx.stroke();
  } else if (el.type === "arrow" && el.startPoint && el.endPoint) {
    const { x: x1, y: y1 } = el.startPoint;
    const { x: x2, y: y2 } = el.endPoint;
    const headLength = Math.max(12, el.strokeWidth * 3);
    const angle = Math.atan2(y2 - y1, x2 - x1);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLength * Math.cos(angle - Math.PI / 6),
      y2 - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x2 - headLength * Math.cos(angle + Math.PI / 6),
      y2 - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  } else if (el.type === "rect" && el.startPoint && el.endPoint) {
    const rx = Math.min(el.startPoint.x, el.endPoint.x);
    const ry = Math.min(el.startPoint.y, el.endPoint.y);
    const rw = Math.abs(el.endPoint.x - el.startPoint.x);
    const rh = Math.abs(el.endPoint.y - el.startPoint.y);

    if (el.filled) {
      ctx.fillStyle = el.color;
      ctx.fillRect(rx, ry, rw, rh);
    }
    ctx.strokeRect(rx, ry, rw, rh);
  } else if (el.type === "circle" && el.startPoint && el.endPoint) {
    const cx = (el.startPoint.x + el.endPoint.x) / 2;
    const cy = (el.startPoint.y + el.endPoint.y) / 2;
    const rx = Math.abs(el.endPoint.x - el.startPoint.x) / 2;
    const ry = Math.abs(el.endPoint.y - el.startPoint.y) / 2;

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    if (el.filled) {
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === "text" && el.startPoint && el.text) {
    const size = el.fontSize || 20;
    ctx.font = `600 ${size}px Pretendard, system-ui, sans-serif`;
    ctx.fillStyle = el.color;
    ctx.fillText(el.text, el.startPoint.x, el.startPoint.y);
  }

  ctx.restore();
}

export function renderDrawingCanvas(
  canvas: HTMLCanvasElement | null,
  bgPattern: BgPattern,
  elements: DrawElement[],
  currentElement: DrawElement | null,
  panOffset: Point,
  zoomLevel: number
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.width / dpr;
  const height = canvas.height / dpr;

  ctx.clearRect(0, 0, width, height);
  drawBackgroundPattern(ctx, width, height, bgPattern);

  ctx.save();
  ctx.translate(panOffset.x, panOffset.y);
  ctx.scale(zoomLevel, zoomLevel);

  elements.forEach((el) => drawSingleElement(ctx, el, bgPattern));

  if (currentElement) {
    drawSingleElement(ctx, currentElement, bgPattern);
  }
  ctx.restore();
}
