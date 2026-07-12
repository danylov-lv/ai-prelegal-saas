import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppHeader from "./AppHeader";
import { signIn } from "@/lib/auth";
import { logoutRequest } from "@/lib/auth-api";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
}));

vi.mock("@/lib/auth-api", () => ({
  logoutRequest: vi.fn(),
}));

const logoutMock = vi.mocked(logoutRequest);

describe("AppHeader", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    logoutMock.mockReset();
    logoutMock.mockResolvedValue(undefined);
  });

  it("renders navigation links", () => {
    render(<AppHeader />);
    expect(screen.getByRole("link", { name: "Create" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "My Documents" })
    ).toBeInTheDocument();
  });

  it("signs out: calls the server, clears the token, redirects", async () => {
    signIn("tok-123");
    const user = userEvent.setup();
    render(<AppHeader />);

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => expect(logoutMock).toHaveBeenCalled());
    expect(window.localStorage.getItem("prelegal.token")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("signs out even when the server call fails", async () => {
    signIn("tok-123");
    logoutMock.mockRejectedValue(new Error("network"));
    const user = userEvent.setup();
    render(<AppHeader />);

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() =>
      expect(window.localStorage.getItem("prelegal.token")).toBeNull()
    );
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
