import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";

import { setConfig } from "../src/globals.ts";
import { getCurrentNormalizedUrl } from "../src/utils.ts";

describe("utils", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setConfig({ apiKey: "key", realm: "test" });
  });

  afterEach(() => vi.unstubAllGlobals());
  describe("normalizeUrl", () => {
    // Since normalizeUrl is not exported, we'll test it indirectly through getCurrentNormalizedUrl
    it("removes query parameters and fragment from URL", () => {
      // Mock window.location
      vi.stubGlobal("window", {
        location: {
          href: "https://example.com/path?query=value#fragment",
        },
      });

      const result = getCurrentNormalizedUrl();
      expect(result).toBe("https://example.com/path");
    });

    it("handles URLs with no query parameters or fragment", () => {
      // Mock window.location
      vi.stubGlobal("window", {
        location: {
          href: "https://example.com/path",
        },
      });

      const result = getCurrentNormalizedUrl();
      expect(result).toBe("https://example.com/path");
    });

    it("preserves trailing slash if present", () => {
      // Mock window.location
      vi.stubGlobal("window", {
        location: {
          href: "https://example.com/path/?query=value#fragment",
        },
      });

      const result = getCurrentNormalizedUrl();
      expect(result).toBe("https://example.com/path/");
    });

    it("returns original URL when URL parsing fails", () => {
      // Mock console.warn to verify it's called
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Create an invalid URL that will cause the URL constructor to throw
      const invalidUrl = "invalid://url:with:multiple:colons";

      // Mock window.location with the invalid URL
      vi.stubGlobal("window", {
        location: {
          href: invalidUrl,
        },
      });

      const result = getCurrentNormalizedUrl();

      // Verify the result is the original invalid URL
      expect(result).toBe(invalidUrl);

      // Verify console.warn was called with the expected arguments
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "Failed to parse URL:",
        invalidUrl,
        expect.objectContaining({ name: "TypeError" }),
      );

      // Restore console.warn
      consoleWarnSpy.mockRestore();
    });
  });

  describe("getCurrentNormalizedUrl", () => {
    it("returns null when window is undefined", () => {
      // Set window to undefined
      vi.stubGlobal("window", undefined);

      const result = getCurrentNormalizedUrl();
      expect(result).toBeNull();
    });

    it("returns null when window.location is undefined", () => {
      // Set window.location to undefined
      vi.stubGlobal("window", {});

      const result = getCurrentNormalizedUrl();
      expect(result).toBeNull();
    });

    it("handles errors gracefully", () => {
      // Mock window.location to throw an error when accessed
      vi.stubGlobal("window", {
        get location() {
          throw new Error("Test error");
        },
      });

      const result = getCurrentNormalizedUrl();
      expect(result).toBeNull();
    });

    it("returns normalized URL when window.location is available", () => {
      // Mock window.location
      vi.stubGlobal("window", {
        location: {
          href: "https://example.com/path?query=value#fragment",
        },
      });

      const result = getCurrentNormalizedUrl();
      expect(result).toBe("https://example.com/path");
    });

    it("uses the configured page URL instead of window.location", () => {
      setConfig({
        apiKey: "key",
        realm: "test",
        pageUrl: "https://lms.example/scorm/course-42/lesson-1",
      });
      vi.stubGlobal("window", {
        location: { href: "https://lms.example/scorm/player?lesson=1" },
      });

      expect(getCurrentNormalizedUrl()).toBe("https://lms.example/scorm/course-42/lesson-1");
    });
  });
});
