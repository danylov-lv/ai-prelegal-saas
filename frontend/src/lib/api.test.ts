import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./api";
import { signIn } from "./auth";

const fetchMock = vi.fn();

describe("apiFetch", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("attaches the bearer token when signed in", async () => {
    signIn("tok-123");
    fetchMock.mockResolvedValue({ ok: true, status: 200 });

    await apiFetch("/api/documents");

    const [, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer tok-123");
  });

  it("does not attach a token when signed out", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200 });

    await apiFetch("/api/catalog");

    const [, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBeNull();
  });

  it("clears the session and throws on 401", async () => {
    signIn("tok-123");
    fetchMock.mockResolvedValue({ ok: false, status: 401 });

    await expect(apiFetch("/api/documents")).rejects.toThrow(/session has expired/i);
    expect(window.localStorage.getItem("prelegal.token")).toBeNull();
  });

  it("passes non-401 responses through", async () => {
    const response = { ok: false, status: 500 };
    fetchMock.mockResolvedValue(response);

    const result = await apiFetch("/api/documents");
    expect(result).toBe(response);
  });
});
