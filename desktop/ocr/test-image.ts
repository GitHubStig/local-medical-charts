/**
 * The image Test connection asks a model to read: a small fictional report with
 * one result, drawn with mupdf when first needed, so no image file lives in the
 * repo. mupdf is also what turns uploaded PDFs into page images.
 */
import * as mupdf from "mupdf";
import { simplePdf } from "./simple-pdf.ts";

export const TEST_IMAGE_ANSWER = "4.7";

let png: Uint8Array | null = null;

/** The test page as PNG bytes, rendered at twice its size so small text stays sharp. */
export function testImagePng(): Uint8Array {
  if (!png) {
    // Laid out like a real report: on a bare two-line page, medgemma2:e4b's
    // first attempt wrote the lab's name and then only blank lines.
    const pdf = simplePdf([[
      "NORTHSIDE PATHOLOGY",
      "8 Alder Lane, Brookfield   Tel (02) 5550 0148",
      "",
      "Patient: TEST PAGE      Collected: 14/01/25 08:30",
      "",
      "TEST          RESULT   UNIT     REFERENCE",
      "RENAL FUNCTION",
      `POTASSIUM     ${TEST_IMAGE_ANSWER}      mmol/L   3.5 - 5.1`,
      "",
      "End of report",
    ]], { width: 460, height: 300, fontSize: 12, margin: 24, lineHeight: 22 });
    const doc = mupdf.Document.openDocument(pdf, "application/pdf");
    const pixmap = doc.loadPage(0).toPixmap(
      mupdf.Matrix.scale(2, 2),
      mupdf.ColorSpace.DeviceRGB,
      false,
      true,
    );
    png = pixmap.asPNG();
  }
  return png;
}
