import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SignupPage from "./page";
import { getToken } from "@/lib/auth";
import { signupRequest } from "@/lib/auth-api";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/lib/auth-api", () => ({
  signupRequest: vi.fn(),
}));

const signupMock = vi.mocked(signupRequest);

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  password: string,
  confirm: string
) {
  await user.type(screen.getByPlaceholderText("you@example.com"), "a@b.com");
  await user.type(screen.getByPlaceholderText("At least 8 characters"), password);
  await user.type(screen.getByPlaceholderText("********"), confirm);
}

describe("SignupPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    signupMock.mockReset();
  });

  it("stores the token and redirects on success", async () => {
    signupMock.mockResolvedValue({
      token: "tok-123",
      user: { id: 1, email: "a@b.com" },
    });
    const user = userEvent.setup();
    render(<SignupPage />);

    await fill(user, "password123", "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(signupMock).toHaveBeenCalledWith("a@b.com", "password123");
    expect(getToken()).toBe("tok-123");
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("blocks submission when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    await fill(user, "password123", "different1");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Passwords do not match."
    );
    expect(signupMock).not.toHaveBeenCalled();
  });

  it("surfaces a duplicate-email error from the server", async () => {
    signupMock.mockRejectedValue(
      new Error("An account with this email already exists.")
    );
    const user = userEvent.setup();
    render(<SignupPage />);

    await fill(user, "password123", "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists."
    );
    expect(getToken()).toBeNull();
  });
});
