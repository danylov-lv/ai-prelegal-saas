import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendChatMessage } from "./chat-api";

const fetchMock = vi.fn();

describe("sendChatMessage", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts messages, document_type and form_data to the chat endpoint", async () => {
    const responseBody = {
      reply: "What is the Customer?",
      document_type: "ai-addendum",
      form_data: { "coverpage.customer": "Acme" },
      is_complete: false,
      missing_fields: ["coverpage.provider"],
      suggested_document_type: null,
    };
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(responseBody),
    });

    const result = await sendChatMessage(
      [{ role: "user", content: "Hello" }],
      "ai-addendum",
      { "coverpage.customer": "Acme" }
    );

    expect(fetchMock).toHaveBeenCalledWith("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Hello" }],
        document_type: "ai-addendum",
        form_data: { "coverpage.customer": "Acme" },
      }),
    });
    expect(result).toEqual(responseBody);
  });

  it("throws a friendly error when the response is not ok", async () => {
    fetchMock.mockResolvedValue({ ok: false });

    await expect(
      sendChatMessage([{ role: "user", content: "Hello" }], null, {})
    ).rejects.toThrow("The AI chat service is unavailable. Please try again.");
  });
});
