import { apiFetch } from "./api";
import type {
  FormData,
  SavedDocumentDetail,
  SavedDocumentSummary,
} from "./types";

export async function saveDocument(
  documentType: string,
  title: string,
  formData: FormData
): Promise<SavedDocumentSummary> {
  const response = await apiFetch("/api/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      document_type: documentType,
      title,
      form_data: formData,
    }),
  });
  if (!response.ok) {
    throw new Error("Could not save the document.");
  }
  return response.json() as Promise<SavedDocumentSummary>;
}

export async function listDocuments(): Promise<SavedDocumentSummary[]> {
  const response = await apiFetch("/api/documents");
  if (!response.ok) {
    throw new Error("Could not load your saved documents.");
  }
  return response.json() as Promise<SavedDocumentSummary[]>;
}

export async function getDocument(id: number): Promise<SavedDocumentDetail> {
  const response = await apiFetch(`/api/documents/${id}`);
  if (!response.ok) {
    throw new Error("Could not load the document.");
  }
  return response.json() as Promise<SavedDocumentDetail>;
}
