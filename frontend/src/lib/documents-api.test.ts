import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDocument, listDocuments, saveDocument } from "./documents-api";
import { signIn } from "./auth";

const fetchMock = vi.fn();

describe("documents-api", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.clear();
    signIn("tok-123");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts a document with the auth header", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 1 }),
    });

    await saveDocument("ai-addendum", "My Draft", { "coverpage.customer": "Acme" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/documents");
    expect(init.method).toBe("POST");
    expect((init.headers as Headers).get("Authorization")).toBe("Bearer tok-123");
    expect(JSON.parse(init.body)).toEqual({
      document_type: "ai-addendum",
      title: "My Draft",
      form_data: { "coverpage.customer": "Acme" },
    });
  });

  it("lists documents", async () => {
    const summaries = [
      { id: 1, title: "A", document_type: "csa", created_at: 1 },
    ];
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(summaries),
    });

    const result = await listDocuments();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/documents");
    expect(result).toEqual(summaries);
  });

  it("gets a single document", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ id: 7, form_data: {} }),
    });

    await getDocument(7);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/documents/7");
  });

  it("throws a friendly error when saving fails", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 400 });
    await expect(
      saveDocument("bad", "x", {})
    ).rejects.toThrow("Could not save the document.");
  });
});
