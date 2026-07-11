"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isSignedIn } from "@/lib/auth";
import { fetchCatalog, fetchRenderedDoc } from "@/lib/catalog-api";
import { downloadDocumentPdf } from "@/lib/download";
import AiChat from "@/components/AiChat";
import CatalogPicker from "@/components/CatalogPicker";
import DocumentPreview from "@/components/DocumentPreview";
import type { CatalogEntry, FormData, RenderedDoc } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [documentType, setDocumentType] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({});
  const [rendered, setRendered] = useState<RenderedDoc | null>(null);
  const [downloading, setDownloading] = useState(false);
  const renderSeq = useRef(0);

  useEffect(() => {
    if (isSignedIn()) {
      setAuthorized(true);
    } else {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    fetchCatalog().then(setCatalog).catch(() => setCatalog([]));
  }, []);

  useEffect(() => {
    if (!documentType) {
      setRendered(null);
      return;
    }
    const seq = ++renderSeq.current;
    const timer = setTimeout(() => {
      fetchRenderedDoc(documentType, formData)
        .then((doc) => {
          if (seq === renderSeq.current) setRendered(doc);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [documentType, formData]);

  const selectDocument = useCallback((slug: string) => {
    setDocumentType(slug);
    setFormData({});
  }, []);

  const documentName =
    catalog.find((entry) => entry.slug === documentType)?.name ?? null;

  async function handleDownload() {
    if (!rendered || !documentName) return;
    setDownloading(true);
    try {
      await downloadDocumentPdf(rendered, documentName);
    } catch (err) {
      console.error("PDF download failed:", err);
    } finally {
      setDownloading(false);
    }
  }

  if (!authorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 no-print">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Prelegal Document Creator
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {documentName ?? "Draft legal agreements from standard templates"}
            </p>
          </div>
          {documentType && (
            <button
              type="button"
              onClick={() => setDocumentType(null)}
              className="text-sm text-gray-600 hover:text-gray-900 underline"
            >
              Change document type
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {!documentType ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <CatalogPicker onSelect={selectDocument} />
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <AiChat
                key="no-doc"
                documentType={null}
                documentName={null}
                formData={formData}
                onFormDataChange={setFormData}
                onDocumentTypeChange={selectDocument}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm no-print">
              <AiChat
                key={documentType}
                documentType={documentType}
                documentName={documentName}
                formData={formData}
                onFormDataChange={setFormData}
                onDocumentTypeChange={selectDocument}
              />
            </div>

            <div className="flex flex-col gap-3">
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm no-print sticky top-6">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-700">
                    Live Preview
                  </span>
                  <button
                    onClick={handleDownload}
                    disabled={downloading || !rendered}
                    className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {downloading ? "Generating..." : "Download PDF"}
                  </button>
                </div>
                <div
                  className="overflow-y-auto"
                  style={{ maxHeight: "calc(100vh - 180px)" }}
                >
                  {rendered && <DocumentPreview doc={rendered} />}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
