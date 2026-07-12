import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";
import { getToken } from "@/lib/auth";
import { loginRequest } from "@/lib/auth-api";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/lib/auth-api", () => ({
  loginRequest: vi.fn(),
}));

const loginMock = vi.mocked(loginRequest);

describe("LoginPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    loginMock.mockReset();
  });

  it("stores the token and redirects on success", async () => {
    loginMock.mockResolvedValue({
      token: "tok-123",
      user: { id: 1, email: "a@b.com" },
    });
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("you@example.com"), "a@b.com");
    await user.type(screen.getByPlaceholderText("********"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith("a@b.com", "password123");
    expect(getToken()).toBe("tok-123");
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("shows an error and does not redirect on failure", async () => {
    loginMock.mockRejectedValue(new Error("Invalid email or password."));
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("you@example.com"), "a@b.com");
    await user.type(screen.getByPlaceholderText("********"), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password."
    );
    expect(getToken()).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });
});
