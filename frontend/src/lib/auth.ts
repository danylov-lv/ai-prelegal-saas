"use client";

// Real authentication state. The bearer token returned by the backend is kept
// in localStorage and sent as an Authorization header on API calls. All access
// is SSR-safe because pages are statically prerendered.

const TOKEN_KEY = "prelegal.token";

export function isSignedIn(): boolean {
  return getToken() !== null;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function signIn(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function signOut(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
}
