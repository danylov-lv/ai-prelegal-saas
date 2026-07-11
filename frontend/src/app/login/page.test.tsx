import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";
import { isSignedIn } from "@/lib/auth";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

describe("LoginPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
  });

  it("signs in with any input and redirects to the home page", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("you@example.com"), "a@b.com");
    await user.type(screen.getByPlaceholderText("********"), "whatever");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(isSignedIn()).toBe(true);
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("accepts empty credentials (fake login)", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(isSignedIn()).toBe(true);
    expect(replace).toHaveBeenCalledWith("/");
  });
});
