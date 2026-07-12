import { apiFetch } from "./api";
import type { ChatMessage, ChatResponse, FormData } from "./types";

// The backend only needs recent context (the fallback reads the last user
// message, OpenRouter uses the last 20). Send a bounded tail so long documents
// never exceed the request's message limit.
const MAX_MESSAGES = 20;

export async function sendChatMessage(
  messages: ChatMessage[],
  documentType: string | null,
  formData: FormData
): Promise<ChatResponse> {
  const response = await apiFetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: messages.slice(-MAX_MESSAGES),
      document_type: documentType,
      form_data: formData,
    }),
  });

  if (!response.ok) {
    throw new Error("The AI chat service is unavailable. Please try again.");
  }

  return response.json() as Promise<ChatResponse>;
}
