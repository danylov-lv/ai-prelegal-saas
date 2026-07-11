import type { ChatMessage, ChatResponse, NdaFormData } from "./types";

export async function sendChatMessage(
  messages: ChatMessage[],
  formData: NdaFormData
): Promise<ChatResponse> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, form_data: formData }),
  });

  if (!response.ok) {
    throw new Error("The AI chat service is unavailable. Please try again.");
  }

  return response.json() as Promise<ChatResponse>;
}
