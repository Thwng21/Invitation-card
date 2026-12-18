"use client";

import { toPng } from "html-to-image";
import { PDFDocument, rgb } from "pdf-lib";
import { fontsReady } from "@/components/design/FontLoader";

const MM_TO_PT = 72 / 25.4;

/** Rasterises a rendered DesignCanvas element at `dpi` for its physical width. */
export async function renderPagePng(el: HTMLElement, widthMm: number, dpi: number, watermark?: string): Promise<string> {
  await fontsReady();
  const targetPx = (widthMm / 25.4) * dpi;
  const pixelRatio = targetPx / el.getBoundingClientRect().width;
  const png = await toPng(el, { pixelRatio, cacheBust: true });
  return watermark ? stampWatermark(png, watermark) : png;
}

/** Repeats a diagonal proof mark across the image (unpaid exports). */
async function stampWatermark(src: string, text: string): Promise<string> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const size = Math.round(c.width / 22);
  g.font = `600 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
  g.fillStyle = "rgba(122, 31, 43, 0.22)";
  g.textAlign = "center";
  g.translate(c.width / 2, c.height / 2);
  g.rotate(-Math.atan2(c.height, c.width));
  const step = size * 4;
  const span = Math.hypot(c.width, c.height);
  for (let y = -span / 2; y <= span / 2; y += step) {
    for (let x = -span / 2; x <= span / 2; x += g.measureText(text).width + size * 3) g.fillText(text, x, y);
  }
  return c.toDataURL("image/png");
}

export function download(dataUrl: string | Blob, filename: string) {
  const a = document.createElement("a");
  a.href = typeof dataUrl === "string" ? dataUrl : URL.createObjectURL(dataUrl);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof dataUrl !== "string") setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/**
 * Print-ready PDF: one page per card side, artwork at 300 DPI including the
 * bleed, trim box set to the finished size, crop marks in the slug area.
 */
export async function buildPrintPdf(pages: { png: string }[], canvas: { width: number; height: number; bleed: number }, meta: { title: string }) {
  const SLUG = 8; // mm of margin outside the bleed for crop marks
  const pdf = await PDFDocument.create();
  pdf.setTitle(meta.title);
  pdf.setCreator("Thiệp Mời Atelier");
  pdf.setProducer("Thiệp Mời Atelier");
  const W = canvas.width + 2 * (canvas.bleed + SLUG);
  const H = canvas.height + 2 * (canvas.bleed + SLUG);

  for (const p of pages) {
    const page = pdf.addPage([W * MM_TO_PT, H * MM_TO_PT]);
    const img = await pdf.embedPng(p.png);
    const x = SLUG * MM_TO_PT, y = SLUG * MM_TO_PT;
    page.drawImage(img, { x, y, width: (canvas.width + 2 * canvas.bleed) * MM_TO_PT, height: (canvas.height + 2 * canvas.bleed) * MM_TO_PT });
    const trimX = (SLUG + canvas.bleed) * MM_TO_PT, trimY = (SLUG + canvas.bleed) * MM_TO_PT;
    const trimW = canvas.width * MM_TO_PT, trimH = canvas.height * MM_TO_PT;
    page.setTrimBox(trimX, trimY, trimW, trimH);
    page.setBleedBox(x, y, (canvas.width + 2 * canvas.bleed) * MM_TO_PT, (canvas.height + 2 * canvas.bleed) * MM_TO_PT);

    // Crop marks: 5 mm lines starting 1 mm outside the bleed, at each trim edge.
    const len = 5 * MM_TO_PT, gap = (canvas.bleed + 1) * MM_TO_PT;
    const mark = { thickness: 0.25, color: rgb(0, 0, 0) };
    const xs = [trimX, trimX + trimW], ys = [trimY, trimY + trimH];
    for (const cx of xs) {
      page.drawLine({ start: { x: cx, y: trimY - gap }, end: { x: cx, y: trimY - gap - len }, ...mark });
      page.drawLine({ start: { x: cx, y: trimY + trimH + gap }, end: { x: cx, y: trimY + trimH + gap + len }, ...mark });
    }
    for (const cy of ys) {
      page.drawLine({ start: { x: trimX - gap, y: cy }, end: { x: trimX - gap - len, y: cy }, ...mark });
      page.drawLine({ start: { x: trimX + trimW + gap, y: cy }, end: { x: trimX + trimW + gap + len, y: cy }, ...mark });
    }
  }
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
