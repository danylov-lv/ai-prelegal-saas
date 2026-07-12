import { apiFetch } from "./api";
import type { AuthResponse, UserOut } from "./types";

async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.detail === "string") return body.detail;
  } catch {
    // Ignore parse errors and use the fallback.
  }
  return fallback;
}

export async function signupRequest(
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not create your account."));
  }
  return response.json() as Promise<AuthResponse>;
}

export async function loginRequest(
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not sign you in."));
  }
  return response.json() as Promise<AuthResponse>;
}

export async function logoutRequest(): Promise<void> {
  await apiFetch("/api/auth/logout", { method: "POST" });
}

export async function fetchMe(): Promise<UserOut> {
  const response = await apiFetch("/api/auth/me");
  if (!response.ok) {
    throw new Error("Could not load your account.");
  }
  return response.json() as Promise<UserOut>;
}
