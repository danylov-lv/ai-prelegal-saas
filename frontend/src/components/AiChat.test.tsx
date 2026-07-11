import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AiChat from "./AiChat";
import { sendChatMessage } from "@/lib/chat-api";

vi.mock("@/lib/chat-api", () => ({
  sendChatMessage: vi.fn(),
}));

const mockedSendChatMessage = vi.mocked(sendChatMessage);

function renderChat(overrides = {}) {
  const props = {
    documentType: "ai-addendum",
    documentName: "AI Addendum",
    formData: {},
    onFormDataChange: vi.fn(),
    onDocumentTypeChange: vi.fn(),
    ...overrides,
  };
  render(<AiChat {...props} />);
  return props;
}

function primeResponse(reply: string) {
  return {
    reply,
    document_type: "ai-addendum",
    form_data: {},
    is_complete: false,
    missing_fields: ["coverpage.customer"],
    suggested_document_type: null,
  };
}

describe("AiChat", () => {
  beforeEach(() => {
    mockedSendChatMessage.mockReset();
    // Default resolution for the on-mount priming request.
    mockedSendChatMessage.mockResolvedValue(primeResponse("What is the Customer?"));
  });

  it("shows a document-specific initial message", () => {
    renderChat();
    expect(
      screen.getByText(/Let's create your AI Addendum/i)
    ).toBeInTheDocument();
  });

  it("asks the first field question on mount", async () => {
    renderChat();
    expect(
      await screen.findByText("What is the Customer?")
    ).toBeInTheDocument();
    expect(mockedSendChatMessage).toHaveBeenCalledWith(
      expect.any(Array),
      "ai-addendum",
      {}
    );
  });

  it("shows a generic prompt before a document is chosen", () => {
    renderChat({ documentType: null, documentName: null });
    expect(
      screen.getByText(/Which legal document would you like to create/i)
    ).toBeInTheDocument();
    expect(mockedSendChatMessage).not.toHaveBeenCalled();
  });

  it("sends a message with document_type and renders the assistant reply", async () => {
    const user = userEvent.setup();
    const onFormDataChange = vi.fn();
    mockedSendChatMessage.mockReset();
    mockedSendChatMessage.mockResolvedValueOnce(primeResponse("What is the Customer?"));
    mockedSendChatMessage.mockResolvedValueOnce({
      reply: "Got it. What is the Provider?",
      document_type: "ai-addendum",
      form_data: { "coverpage.customer": "Acme" },
      is_complete: false,
      missing_fields: ["coverpage.provider"],
      suggested_document_type: null,
    });

    renderChat({ onFormDataChange });
    await screen.findByText("What is the Customer?");

    await user.type(screen.getByLabelText("Chat message"), "Customer is Acme");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(mockedSendChatMessage).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ role: "user", content: "Customer is Acme" }),
      ]),
      "ai-addendum",
      {}
    );
    expect(
      await screen.findByText("Got it. What is the Provider?")
    ).toBeInTheDocument();
    expect(onFormDataChange).toHaveBeenCalledWith({ "coverpage.customer": "Acme" });
  });

  it("propagates an AI-detected document type", async () => {
    const user = userEvent.setup();
    const onDocumentTypeChange = vi.fn();
    mockedSendChatMessage.mockResolvedValue({
      reply: "I'll create a CSA.",
      document_type: "csa",
      form_data: {},
      is_complete: false,
      missing_fields: [],
      suggested_document_type: null,
    });

    renderChat({
      documentType: null,
      documentName: null,
      onDocumentTypeChange,
    });

    await user.type(screen.getByLabelText("Chat message"), "I need a cloud service agreement");
    await user.click(screen.getByRole("button", { name: /send/i }));

    await screen.findByText("I'll create a CSA.");
    expect(onDocumentTypeChange).toHaveBeenCalledWith("csa");
  });

  it("keeps a newline when Shift+Enter is pressed", async () => {
    const user = userEvent.setup();
    // No document type -> no priming request, so the input starts idle.
    renderChat({ documentType: null, documentName: null });

    await user.type(screen.getByLabelText("Chat message"), "Line 1");
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    await user.type(screen.getByLabelText("Chat message"), "Line 2");

    expect(screen.getByLabelText("Chat message")).toHaveValue("Line 1\nLine 2");
    expect(mockedSendChatMessage).not.toHaveBeenCalled();
  });

  it("shows an error when the chat request fails", async () => {
    const user = userEvent.setup();
    mockedSendChatMessage.mockReset();
    mockedSendChatMessage.mockResolvedValueOnce(primeResponse("What is the Customer?"));
    mockedSendChatMessage.mockRejectedValueOnce(new Error("Service unavailable"));

    renderChat();
    await screen.findByText("What is the Customer?");

    await user.type(screen.getByLabelText("Chat message"), "Hello");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Service unavailable")).toBeInTheDocument();
    expect(
      screen.getByText(/I could not update the document right now/i)
    ).toBeInTheDocument();
  });

  it("disables send while the input is empty", () => {
    renderChat({ documentType: null, documentName: null });
    expect(screen.getByRole("button", { name: /send/i })).toBeDisabled();
  });
});
