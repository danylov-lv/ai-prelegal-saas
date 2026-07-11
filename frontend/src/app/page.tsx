"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { defaultFormData, buildNda } from "@/lib/nda-content";
import { downloadNdaPdf } from "@/lib/download";
import { isSignedIn } from "@/lib/auth";
import AiChat from "@/components/AiChat";
import NdaPreview from "@/components/NdaPreview";
import type { NdaFormData } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [formData, setFormData] = useState<NdaFormData>(defaultFormData);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (isSignedIn()) {
      setAuthorized(true);
    } else {
      router.replace("/login");
    }
  }, [router]);

  const nda = buildNda(formData);

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadNdaPdf(formData);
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
        <div className="max-w-7xl mx-auto">
          <h1 className="text-lg font-semibold text-gray-900">
            Mutual NDA Creator
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Common Paper Mutual Non-Disclosure Agreement Version 1.0
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm no-print">
            <AiChat formData={formData} onFormDataChange={setFormData} />
          </div>

          <div className="flex flex-col gap-3">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm no-print sticky top-6">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                <span className="text-sm font-medium text-gray-700">
                  Live Preview
                </span>
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {downloading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      Download PDF
                    </>
                  )}
                </button>
              </div>
              <div
                className="overflow-y-auto"
                style={{ maxHeight: "calc(100vh - 180px)" }}
              >
                <NdaPreview nda={nda} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
