/** Draws the items of a PDF page on a canvas, for the PNG of a sheet. */
import { createDrawingCanvas } from '../lib/exportPng';
import { PAGE_H, PAGE_W, type Measure, type PageItem } from './pdfPages/sheet';

const FONT = '"Inter Variable", "Segoe UI", system-ui, sans-serif';
const font = (size: number, bold: boolean) => `${bold ? 600 : 400} ${size}px ${FONT}`;

/** A4 landscape at 300 dpi. */
export const SHEET_PX = { width: 3508, height: Math.round((3508 / PAGE_W) * PAGE_H) } as const;

export async function loadSheetFonts(): Promise<void> {
  await Promise.all([document.fonts.load(font(12, false)), document.fonts.load(font(12, true))]);
}

export function createSheetMeasure(): Measure {
  const { ctx } = createDrawingCanvas(1, 1);
  return (text, size, bold) => {
    ctx.font = font(size, bold);
    return ctx.measureText(text).width;
  };
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** The page on a canvas of `SHEET_PX`; an item whose image is missing is left out. */
export async function drawSheet(
  items: readonly PageItem[],
  images: ReadonlyMap<string, CanvasImageSource>,
): Promise<HTMLCanvasElement> {
  const vectors = new Map<string, HTMLImageElement>();
  for (const item of items) {
    if (item.kind === 'svg' && !vectors.has(item.svg)) {
      vectors.set(item.svg, await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`));
    }
  }

  const { canvas, ctx } = createDrawingCanvas(SHEET_PX.width, SHEET_PX.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(SHEET_PX.width / PAGE_W, SHEET_PX.width / PAGE_W);
  ctx.textBaseline = 'alphabetic';
  ctx.imageSmoothingQuality = 'high';
  for (const item of items) {
    if (item.kind === 'rect') {
      const { x, y, w, h } = item.box;
      if (item.fill) {
        ctx.fillStyle = item.fill;
        ctx.fillRect(x, y, w, h);
      }
      if (item.stroke) {
        ctx.strokeStyle = item.stroke;
        ctx.lineWidth = item.lineWidth ?? 1;
        ctx.strokeRect(x, y, w, h);
      }
    } else if (item.kind === 'line') {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = item.width;
      ctx.beginPath();
      ctx.moveTo(item.x1, item.y1);
      ctx.lineTo(item.x2, item.y2);
      ctx.stroke();
    } else if (item.kind === 'text') {
      ctx.font = font(item.size, item.bold);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y);
    } else {
      const source = item.kind === 'svg' ? vectors.get(item.svg) : images.get(item.key);
      if (source) ctx.drawImage(source, item.box.x, item.box.y, item.box.w, item.box.h);
    }
  }
  return canvas;
}
