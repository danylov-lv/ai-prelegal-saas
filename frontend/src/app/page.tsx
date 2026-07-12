"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isSignedIn } from "@/lib/auth";
import { fetchCatalog, fetchRenderedDoc } from "@/lib/catalog-api";
import { saveDocument } from "@/lib/documents-api";
import { downloadDocumentPdf } from "@/lib/download";
import AiChat from "@/components/AiChat";
import AppHeader from "@/components/AppHeader";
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
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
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

  async function handleSave() {
    if (!rendered || !documentType || !documentName) return;
    const firstParty = rendered.cover.signatories.find((s) => s.value)?.value;
    const suggested = firstParty ? `${documentName} - ${firstParty}` : documentName;
    const title = window.prompt("Save this document as:", suggested);
    if (title === null) return;
    const finalTitle = title.trim() || suggested;

    setSaving(true);
    setSavedNotice("");
    try {
      await saveDocument(documentType, finalTitle, formData);
      setSavedNotice("Saved to My Documents");
    } catch (err) {
      setSavedNotice(
        err instanceof Error ? err.message : "Could not save the document."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!authorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader
        subtitle={documentName ?? "Draft legal agreements from standard templates"}
        right={
          documentType ? (
            <button
              type="button"
              onClick={() => setDocumentType(null)}
              className="text-sm text-gray-600 hover:text-gray-900 underline"
            >
              Change document type
            </button>
          ) : undefined
        }
      />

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
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-200">
                  <div>
                    <span className="text-sm font-medium text-gray-700">
                      Live Preview
                    </span>
                    <p className="text-xs text-brand-gray">
                      Draft only — subject to legal review.
                    </p>
                    {savedNotice && (
                      <p className="text-xs text-brand-purple mt-0.5">
                        {savedNotice}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving || !rendered}
                      className="inline-flex items-center gap-2 rounded bg-brand-purple px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                    >
                      {saving ? "Saving..." : "Save"}
                    </button>
                    <button
                      onClick={handleDownload}
                      disabled={downloading || !rendered}
                      className="inline-flex items-center gap-2 rounded bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                    >
                      {downloading ? "Generating..." : "Download PDF"}
                    </button>
                  </div>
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
