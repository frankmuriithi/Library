import { jsPDF } from "jspdf";
import parchmentTexture from "@/assets/parchment.jpg";

export interface DownloadableScroll {
  id: string;
  title: string;
  author_name: string;
  date_label: string;
  category: string;
  content: unknown;
}

// Palette pulled from the app's parchment theme (oklch → approximate hex).
const INK = "#3a2c1c"; // body text
const INK_FADED = "#6b5842"; // bylines / footer
const SEAL = "#8c2f1e"; // rule / accent
const GOLD = "#a9812e"; // border

let cachedTextureDataUrl: string | null = null;

async function loadTextureDataUrl(): Promise<string> {
  if (cachedTextureDataUrl) return cachedTextureDataUrl;
  const res = await fetch(parchmentTexture);
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  cachedTextureDataUrl = dataUrl;
  return dataUrl;
}

function slugifyFilename(title: string, fallbackId: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `scroll-${fallbackId}`;
}

/** Draws a small ornamental divider (line – dot – line) instead of a unicode
 * glyph, since jsPDF's standard fonts don't include ornamental characters. */
function drawDivider(doc: jsPDF, centerX: number, y: number, width: number) {
  const half = width / 2;
  doc.setDrawColor(SEAL);
  doc.setLineWidth(0.6);
  doc.line(centerX - half, y, centerX - 6, y);
  doc.line(centerX + 6, y, centerX + half, y);
  doc.setFillColor(SEAL);
  doc.circle(centerX, y, 1.6, "F");
}

export async function downloadScrollAsPdf(scroll: DownloadableScroll): Promise<void> {
  const paragraphs = (scroll.content as unknown as string[]) ?? [];
  const texture = await loadTextureDataUrl();

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 64;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - margin;

  function paintPageBackground() {
    doc.addImage(texture, "JPEG", 0, 0, pageWidth, pageHeight);
    doc.setDrawColor(GOLD);
    doc.setLineWidth(1.2);
    doc.rect(margin - 22, margin - 30, contentWidth + 44, pageHeight - (margin - 30) * 2);
  }

  paintPageBackground();
  let y = margin + 20;

  // Title
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(INK);
  const titleLines = doc.splitTextToSize(scroll.title, contentWidth - 20);
  for (const line of titleLines) {
    doc.text(line, pageWidth / 2, y, { align: "center" });
    y += 26;
  }

  // Byline
  y += 4;
  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  doc.setTextColor(INK_FADED);
  doc.text(
    `by ${scroll.author_name} · ${scroll.date_label} · ${scroll.category} shelf`,
    pageWidth / 2,
    y,
    { align: "center" },
  );

  y += 22;
  drawDivider(doc, pageWidth / 2, y, 140);
  y += 34;

  // Body
  doc.setFont("times", "normal");
  doc.setFontSize(12);
  doc.setTextColor(INK);
  const lineHeight = 17;

  const ensureRoom = () => {
    if (y > bottomLimit) {
      doc.addPage();
      paintPageBackground();
      y = margin + 10;
    }
  };

  for (const paragraph of paragraphs) {
    const lines = doc.splitTextToSize(paragraph, contentWidth);
    for (const line of lines) {
      ensureRoom();
      doc.text(line, margin, y);
      y += lineHeight;
    }
    y += 10; // paragraph spacing
  }

  // Footer / closing flourish
  y += 10;
  ensureRoom();
  drawDivider(doc, pageWidth / 2, y, 100);
  y += 24;
  ensureRoom();
  doc.setFont("times", "italic");
  doc.setFontSize(10);
  doc.setTextColor(INK_FADED);
  doc.text("Here the parchment ends, but the thought continues in the reader.", pageWidth / 2, y, {
    align: "center",
  });
  y += 16;
  ensureRoom();
  doc.text("— The Wisdom Academy", pageWidth / 2, y, { align: "center" });

  doc.save(`${slugifyFilename(scroll.title, scroll.id)}.pdf`);
}