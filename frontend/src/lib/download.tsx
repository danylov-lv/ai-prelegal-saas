import type { RenderedDoc } from "./types";

export async function downloadDocumentPdf(
  doc: RenderedDoc,
  documentName: string
): Promise<void> {
  const { pdf } = await import("@react-pdf/renderer");
  const { DocumentPdf } = await import("@/components/DocumentPdf");

  const blob = await pdf(<DocumentPdf doc={doc} />).toBlob();

  const parties = doc.cover.signatories
    .map((party) => party.value.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join("-");
  const base = [documentName, parties].filter(Boolean).join("-");
  const filename = `${base || "document"}.pdf`
    .replace(/[^a-zA-Z0-9.-]/g, "-")
    .replace(/-+/g, "-");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
