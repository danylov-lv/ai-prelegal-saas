import { getToken, signOut } from "./auth";

// Shared fetch wrapper: attaches the bearer token when present and centralises
// 401 handling by clearing the session and redirecting to the login screen.
export async function apiFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(input, { ...init, headers });

  if (response.status === 401) {
    signOut();
    if (typeof window !== "undefined") {
      window.location.href = "/login/";
    }
    throw new Error("Your session has expired. Please sign in again.");
  }

  return response;
}
