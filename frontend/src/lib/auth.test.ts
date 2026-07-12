import { beforeEach, describe, expect, it } from "vitest";
import { getToken, isSignedIn, signIn, signOut } from "./auth";

describe("auth", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reports signed out by default", () => {
    expect(isSignedIn()).toBe(false);
    expect(getToken()).toBeNull();
  });

  it("stores the token and reports signed in", () => {
    signIn("tok-123");
    expect(isSignedIn()).toBe(true);
    expect(getToken()).toBe("tok-123");
  });

  it("clears the token on sign out", () => {
    signIn("tok-123");
    signOut();
    expect(isSignedIn()).toBe(false);
    expect(getToken()).toBeNull();
  });
});
