"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { sendChatMessage } from "@/lib/chat-api";
import type { ChatMessage, FormData } from "@/lib/types";

interface Props {
  documentType: string | null;
  documentName: string | null;
  formData: FormData;
  onFormDataChange: (data: FormData) => void;
  onDocumentTypeChange: (slug: string) => void;
}

function initialMessageFor(documentName: string | null): ChatMessage {
  const content = documentName
    ? `Let's create your ${documentName}. Tell me the details you already know, and I'll fill in the document as we go.`
    : "Which legal document would you like to create? Describe what you need in plain English and I'll find the closest supported document.";
  return { role: "assistant", content };
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-blue-600 text-white"
            : "bg-gray-100 text-gray-800 border border-gray-200"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

export default function AiChat({
  documentType,
  documentName,
  formData,
  onFormDataChange,
  onDocumentTypeChange,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    initialMessageFor(documentName),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const primedRef = useRef(false);

  // Keep focus in the input after the assistant responds.
  useEffect(() => {
    if (!loading) {
      textareaRef.current?.focus();
    }
  }, [loading]);

  // Once a document type is chosen, ask the backend for the first question so
  // the opening turn names the field it wants (works for both the fallback and
  // OpenRouter paths). The component remounts on type switch, resetting this.
  useEffect(() => {
    if (!documentType || primedRef.current) {
      return;
    }
    primedRef.current = true;
    let cancelled = false;
    setLoading(true);
    sendChatMessage([initialMessageFor(documentName)], documentType, {})
      .then((response) => {
        if (!cancelled) {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: response.reply },
          ]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [documentType, documentName]);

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
      const response = await sendChatMessage(
        nextMessages,
        documentType,
        formData
      );
      onFormDataChange(response.form_data);
      setSuggestion(response.suggested_document_type);
      setMessages([
        ...nextMessages,
        { role: "assistant", content: response.reply },
      ]);
      if (response.document_type && response.document_type !== documentType) {
        onDocumentTypeChange(response.document_type);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Chat failed.";
      setError(message);
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            "I could not update the document right now. Please try again in a moment.",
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
          Describe the agreement in plain English. The preview updates as the
          chat fills in the document fields.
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

      {suggestion && !documentType && (
        <button
          type="button"
          onClick={() => onDocumentTypeChange(suggestion)}
          className="rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:border-gray-400"
        >
          Use the suggested document instead
        </button>
      )}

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
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe the document you need, or answer the assistant's questions..."
          className="flex-1 resize-none rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2"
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
