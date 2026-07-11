import type { ChatMessage, ChatResponse, FormData } from "./types";

export async function sendChatMessage(
  messages: ChatMessage[],
  documentType: string | null,
  formData: FormData
): Promise<ChatResponse> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      document_type: documentType,
      form_data: formData,
    }),
  });

  if (!response.ok) {
    throw new Error("The AI chat service is unavailable. Please try again.");
  }

  return response.json() as Promise<ChatResponse>;
}
