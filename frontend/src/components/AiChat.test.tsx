import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AiChat from "./AiChat";
import { defaultFormData } from "@/lib/nda-content";
import { sendChatMessage } from "@/lib/chat-api";
import type { NdaFormData } from "@/lib/types";

vi.mock("@/lib/chat-api", () => ({
  sendChatMessage: vi.fn(),
}));

const mockedSendChatMessage = vi.mocked(sendChatMessage);

describe("AiChat", () => {
  beforeEach(() => {
    mockedSendChatMessage.mockReset();
  });

  it("sends a user message and renders the assistant reply", async () => {
    const user = userEvent.setup();
    const nextFormData: NdaFormData = {
      ...defaultFormData,
      parties: [
        { ...defaultFormData.parties[0], companyName: "Acme Inc" },
        { ...defaultFormData.parties[1], companyName: "Beta LLC" },
      ],
    };
    const onFormDataChange = vi.fn();
    mockedSendChatMessage.mockResolvedValue({
      reply: "I added the party names. What is the effective date?",
      form_data: nextFormData,
      is_complete: false,
      missing_fields: ["effectiveDate"],
    });

    render(
      <AiChat formData={defaultFormData} onFormDataChange={onFormDataChange} />
    );

    await user.type(
      screen.getByLabelText("Chat message"),
      "Party 1 is Acme Inc and Party 2 is Beta LLC."
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(mockedSendChatMessage).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          role: "user",
          content: "Party 1 is Acme Inc and Party 2 is Beta LLC.",
        }),
      ]),
      defaultFormData
    );
    expect(
      await screen.findByText("I added the party names. What is the effective date?")
    ).toBeInTheDocument();
    expect(onFormDataChange).toHaveBeenCalledWith(nextFormData);
  });

  it("shows an error when the chat request fails", async () => {
    const user = userEvent.setup();
    mockedSendChatMessage.mockRejectedValue(new Error("Service unavailable"));

    render(<AiChat formData={defaultFormData} onFormDataChange={vi.fn()} />);

    await user.type(screen.getByLabelText("Chat message"), "Hello");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("Service unavailable")).toBeInTheDocument();
    expect(
      screen.getByText(/I could not update the NDA right now/i)
    ).toBeInTheDocument();
  });

  it("disables send while the input is empty", () => {
    render(<AiChat formData={defaultFormData} onFormDataChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: /send/i })).toBeDisabled();
  });
});
