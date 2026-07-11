import type { NdaFormData } from "./types";
import { buildNda } from "./nda-content";

export async function downloadNdaPdf(data: NdaFormData): Promise<void> {
  const { pdf } = await import("@react-pdf/renderer");
  const { NdaDocument } = await import("@/components/NdaDocument");

  const nda = buildNda(data);
  const blob = await pdf(<NdaDocument nda={nda} />).toBlob();

  const p1 = data.parties[0].companyName.trim() || "Party1";
  const p2 = data.parties[1].companyName.trim() || "Party2";
  const filename = `Mutual-NDA-${p1}-${p2}.pdf`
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
