"use client";

import { useEffect, useState } from "react";
import { fetchCatalog } from "@/lib/catalog-api";
import type { CatalogEntry } from "@/lib/types";

interface Props {
  onSelect: (slug: string) => void;
}

export default function CatalogPicker({ onSelect }: Props) {
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load catalog.")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h2 className="text-lg font-semibold" style={{ color: "#032147" }}>
        Choose a document to create
      </h2>
      <p className="text-sm text-gray-500 mt-1">
        Pick a document below, or just describe what you need in the chat and
        the assistant will find the closest match.
      </p>

      {loading && (
        <p className="mt-4 text-sm text-gray-500" role="status">
          Loading documents...
        </p>
      )}
      {error && (
        <p className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {catalog.map((entry) => (
          <button
            key={entry.slug}
            type="button"
            onClick={() => onSelect(entry.slug)}
            className="text-left rounded-lg border border-gray-200 bg-white p-4 hover:border-gray-400 hover:shadow-sm transition-colors"
          >
            <span className="block text-sm font-medium text-gray-900">
              {entry.name}
            </span>
            <span className="mt-1 block text-xs text-gray-500 line-clamp-3">
              {entry.description}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
