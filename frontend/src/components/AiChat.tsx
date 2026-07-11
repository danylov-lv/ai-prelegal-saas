"use client";

import { FormEvent, KeyboardEvent, useState } from "react";
import { sendChatMessage } from "@/lib/chat-api";
import type { ChatMessage, NdaFormData } from "@/lib/types";

const initialMessage: ChatMessage = {
  role: "assistant",
  content:
    "Tell me about the Mutual NDA you want to create. You can start with the party names, effective date, purpose, governing law, or any details you already know.",
};

interface Props {
  formData: NdaFormData;
  onFormDataChange: (data: NdaFormData) => void;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-[#209dd7] text-white"
            : "bg-gray-100 text-gray-800 border border-gray-200"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

export default function AiChat({ formData, onFormDataChange }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || loading) {
      return;
    }

    const userMessage: ChatMessage = { role: "user", content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await sendChatMessage(nextMessages, formData);
      onFormDataChange(response.form_data);
      setMessages([
        ...nextMessages,
        { role: "assistant", content: response.reply },
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Chat failed.";
      setError(message);
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            "I could not update the NDA right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 h-full min-h-[560px]">
      <div>
        <h2 className="text-lg font-semibold" style={{ color: "#032147" }}>
          AI Chat
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Describe the agreement in plain English. The preview updates as the chat
          fills in Mutual NDA fields.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto rounded-lg border border-gray-200 bg-white p-4 space-y-3">
        {messages.map((message, idx) => (
          <MessageBubble key={`${message.role}-${idx}`} message={message} />
        ))}
        {loading && (
          <div className="text-sm text-gray-500" role="status">
            Assistant is thinking...
          </div>
        )}
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label className="sr-only" htmlFor="chat-message">
          Chat message
        </label>
        <textarea
          id="chat-message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Tell me the party names, effective date, purpose, or governing law..."
          className="min-h-20 flex-1 resize-none rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2"
          style={{ "--tw-ring-color": "#209dd7" } as React.CSSProperties}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="self-end rounded-md px-4 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: "#753991" }}
        >
          Send
        </button>
      </form>
    </section>
  );
}
