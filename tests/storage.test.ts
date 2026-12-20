import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";

import {
  EXTERNAL_COURSE_STORAGE_PREFIX,
  STORAGE_PREFIX,
  USER_STORAGE_KEY,
} from "../src/constants.ts";
import {
  generateExternalCourseKey,
  generateStateKey,
  getExternalCourseFromLocalStorage,
  getStatesFromLocalStorage,
  retrieveData,
  saveExternalCourseToLocalStorage,
  saveStatesToLocalStorage,
  storeData,
} from "../src/storage.ts";
import { StateDataType, type StateOutput } from "../src/types/index.ts";
import * as utils from "../src/utils.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.spyOn(utils, "getCurrentNormalizedUrl").mockReturnValue("http://localhost/test-page");
  if (typeof localStorage !== "undefined") {
    localStorage.clear();
  }
});

describe("storage", () => {
  describe("basic storage operations", () => {
    it("returns null when storage empty", () => {
      expect(retrieveData(USER_STORAGE_KEY)).toBeNull();
    });

    it("saves and reads user", () => {
      const user = { uid: "u", token: "t", is_admin: false };
      storeData(USER_STORAGE_KEY, user);
      expect(retrieveData(USER_STORAGE_KEY)).toEqual(user);
    });

    it("handles JSON parse error", () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      localStorage.setItem("pumproomUser", "{bad json");
      expect(retrieveData(USER_STORAGE_KEY)).toBeNull();
      expect(log).toHaveBeenCalledWith(
        "Cache read error",
        expect.objectContaining({ name: "SyntaxError" }),
      );
    });

    it("ignores storage failures", () => {
      vi.stubGlobal("localStorage", {
        setItem() {
          throw new Error("fail");
        },
      });
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      const user = { uid: "u", token: "t", is_admin: false };
      expect(() => storeData(USER_STORAGE_KEY, user)).not.toThrow();
    });

    it("handles browsers that deny access to localStorage", () => {
      const storageSpy = vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
        throw new DOMException("Access denied", "SecurityError");
      });
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

      try {
        expect(retrieveData(USER_STORAGE_KEY)).toBeNull();
        expect(() => storeData(USER_STORAGE_KEY, { uid: "u" })).not.toThrow();
        expect(errorSpy).toHaveBeenCalledTimes(2);
      } finally {
        storageSpy.mockRestore();
        errorSpy.mockRestore();
      }
    });
  });

  describe("state storage operations", () => {
    it("generates correct state key", () => {
      const stateName = "testState";
      const userId = "user123";

      // getCurrentNormalizedUrl is already mocked to return 'http://localhost/test-page'
      const key = generateStateKey(stateName, userId);
      expect(key).toBe(`${STORAGE_PREFIX}:http://localhost/test-page:${stateName}:${userId}`);

      // Verify that getCurrentNormalizedUrl was called
      expect(utils.getCurrentNormalizedUrl).toHaveBeenCalled();
    });

    it("saves states to localStorage", () => {
      const userId = "user123";
      const states: StateOutput[] = [
        { name: "state1", value: "value1", data_type: StateDataType.str },
        { name: "state2", value: 42, data_type: StateDataType.int },
      ];

      saveStatesToLocalStorage(states, userId);

      // Verify states were saved
      const key1 = generateStateKey("state1", userId);
      const key2 = generateStateKey("state2", userId);

      const savedState1: unknown = JSON.parse(localStorage.getItem(key1) || "");
      const savedState2: unknown = JSON.parse(localStorage.getItem(key2) || "");

      expect(savedState1).toEqual(states[0]);
      expect(savedState2).toEqual(states[1]);
    });

    it("retrieves states from localStorage", () => {
      const userId = "user123";
      const states: StateOutput[] = [
        { name: "state1", value: "value1", data_type: StateDataType.str },
        { name: "state2", value: 42, data_type: StateDataType.int },
      ];

      // Save states directly
      states.forEach((state) => {
        const key = generateStateKey(state.name, userId);
        localStorage.setItem(key, JSON.stringify(state));
      });

      // Retrieve states
      const retrievedStates = getStatesFromLocalStorage(["state1", "state2"], userId);
      expect(retrievedStates).toEqual(states);
    });

    it("handles missing states gracefully", () => {
      const userId = "user123";
      const retrievedStates = getStatesFromLocalStorage(["nonexistent"], userId);
      expect(retrievedStates).toEqual([]);
    });

    it("handles localStorage errors when saving", () => {
      vi.stubGlobal("localStorage", {
        setItem() {
          throw new Error("fail");
        },
      });
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      const userId = "user123";
      const states: StateOutput[] = [
        { name: "state1", value: "value1", data_type: StateDataType.str },
      ];

      // Should not throw
      expect(() => saveStatesToLocalStorage(states, userId)).not.toThrow();
    });

    it("handles localStorage errors when retrieving", () => {
      vi.stubGlobal("localStorage", {
        getItem() {
          throw new Error("fail");
        },
      });
      vi.spyOn(console, "warn").mockImplementation(() => undefined);

      const userId = "user123";

      // Should not throw and return empty array
      const retrievedStates = getStatesFromLocalStorage(["state1"], userId);
      expect(retrievedStates).toEqual([]);
    });
  });

  describe("course storage operations", () => {
    it("generates correct course key", () => {
      const key = generateExternalCourseKey();
      expect(key).toBe(`${EXTERNAL_COURSE_STORAGE_PREFIX}:http://localhost/test-page`);
      expect(utils.getCurrentNormalizedUrl).toHaveBeenCalled();
    });

    it("saves and retrieves course data", () => {
      const data = {
        external_course: {
          uid: "course-1",
          visible_name: "Course One",
          url: "https://example.com/course",
          is_paid: true,
          student_chat_url: null,
          helper_task: null,
          vote_task: null,
        },
      };

      saveExternalCourseToLocalStorage(data);
      const cached = getExternalCourseFromLocalStorage();
      expect(cached).toEqual(data);
    });

    it("returns null when course cache is missing", () => {
      const cached = getExternalCourseFromLocalStorage();
      expect(cached).toBeNull();
    });
  });
});
