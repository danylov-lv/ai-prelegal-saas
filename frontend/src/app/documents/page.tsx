"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSignedIn } from "@/lib/auth";
import { fetchRenderedDoc } from "@/lib/catalog-api";
import { getDocument, listDocuments } from "@/lib/documents-api";
import { downloadDocumentPdf } from "@/lib/download";
import AppHeader from "@/components/AppHeader";
import DocumentPreview from "@/components/DocumentPreview";
import type {
  RenderedDoc,
  SavedDocumentDetail,
  SavedDocumentSummary,
} from "@/lib/types";

export default function DocumentsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [documents, setDocuments] = useState<SavedDocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<SavedDocumentDetail | null>(null);
  const [rendered, setRendered] = useState<RenderedDoc | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (isSignedIn()) {
      setAuthorized(true);
    } else {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (!authorized) return;
    listDocuments()
      .then(setDocuments)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Could not load documents.")
      )
      .finally(() => setLoading(false));
  }, [authorized]);

  async function openDocument(id: number) {
    setError("");
    try {
      const detail = await getDocument(id);
      const doc = await fetchRenderedDoc(detail.document_type, detail.form_data);
      setSelected(detail);
      setRendered(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the document.");
    }
  }

  async function handleDownload() {
    if (!rendered || !selected) return;
    setDownloading(true);
    try {
      await downloadDocumentPdf(rendered, selected.title);
    } catch (err) {
      console.error("PDF download failed:", err);
    } finally {
      setDownloading(false);
    }
  }

  function backToList() {
    setSelected(null);
    setRendered(null);
  }

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader subtitle="Your saved documents" />

      <main className="max-w-7xl mx-auto p-6">
        {error && (
          <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {selected && rendered ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={backToList}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                ← Back to list
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-brand-gray">
                  Draft only — subject to legal review.
                </span>
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 rounded bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {downloading ? "Generating..." : "Download PDF"}
                </button>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-y-auto">
              <DocumentPreview doc={rendered} />
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-brand-navy">
              My Documents
            </h2>
            {loading && (
              <p className="mt-4 text-sm text-gray-500" role="status">
                Loading documents...
              </p>
            )}
            {!loading && documents.length === 0 && (
              <p className="mt-4 text-sm text-gray-500">
                You have not saved any documents yet.{" "}
                <Link href="/" className="font-medium text-brand-blue hover:underline">
                  Create one
                </Link>
                .
              </p>
            )}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => openDocument(doc.id)}
                  className="text-left rounded-lg border border-gray-200 bg-white p-4 hover:border-gray-400 hover:shadow-sm transition-colors"
                >
                  <span className="block text-sm font-medium text-gray-900">
                    {doc.title}
                  </span>
                  <span className="mt-1 block text-xs text-gray-500">
                    {new Date(doc.created_at * 1000).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
