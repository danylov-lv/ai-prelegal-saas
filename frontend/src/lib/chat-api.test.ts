import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultFormData } from "./nda-content";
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

  it("posts messages and form_data to the chat endpoint", async () => {
    const responseBody = {
      reply: "What is the effective date?",
      form_data: defaultFormData,
      is_complete: false,
      missing_fields: ["effectiveDate"],
    };
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(responseBody),
    });

    const result = await sendChatMessage(
      [{ role: "user", content: "Hello" }],
      defaultFormData
    );

    expect(fetchMock).toHaveBeenCalledWith("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Hello" }],
        form_data: defaultFormData,
      }),
    });
    expect(result).toEqual(responseBody);
  });

  it("throws a friendly error when the response is not ok", async () => {
    fetchMock.mockResolvedValue({ ok: false });

    await expect(
      sendChatMessage([{ role: "user", content: "Hello" }], defaultFormData)
    ).rejects.toThrow("The AI chat service is unavailable. Please try again.");
  });
});
