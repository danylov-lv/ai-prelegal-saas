import { apiFetch } from "./api";
import type { CatalogEntry, FormData, RenderedDoc } from "./types";

export async function fetchCatalog(): Promise<CatalogEntry[]> {
  const response = await apiFetch("/api/catalog");
  if (!response.ok) {
    throw new Error("Could not load the document catalog.");
  }
  return response.json() as Promise<CatalogEntry[]>;
}

export async function fetchRenderedDoc(
  documentType: string,
  formData: FormData
): Promise<RenderedDoc> {
  const response = await apiFetch("/api/render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ document_type: documentType, form_data: formData }),
  });
  if (!response.ok) {
    throw new Error("Could not render the document preview.");
  }
  return response.json() as Promise<RenderedDoc>;
}
