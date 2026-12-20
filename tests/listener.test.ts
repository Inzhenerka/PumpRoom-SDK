import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";

import { initApiClient } from "../src/api-client.ts";
import { authenticate } from "../src/auth.ts";
import * as globals from "../src/globals.ts";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  globals.setConfig({ apiKey: "key", realm: "test", cacheUser: false });
  initApiClient("key");
  // Reset current user
  globals.setCurrentUser(null);
  vi.spyOn(globals, "isAutoListenerRegistered").mockReturnValue(false);
  vi.spyOn(globals, "registerAutoListener");
});

describe("message listener registration", () => {
  it("registers message listener on successful authentication", async () => {
    const user = { uid: "1", token: "t", is_admin: false };

    // Mock the API response
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(user),
      }),
    );

    // Spy on addEventListener
    const addEventListenerSpy = vi.spyOn(window, "addEventListener");

    // Authenticate to set the current user
    await authenticate({ identity: { provider: "lms", id: "user1" } });

    // Verify that addEventListener was called with 'message'
    expect(addEventListenerSpy).toHaveBeenCalledWith("message", expect.any(Function));

    // Verify that registerAutoListener was called
    expect(globals.registerAutoListener).toHaveBeenCalled();
  });
});
