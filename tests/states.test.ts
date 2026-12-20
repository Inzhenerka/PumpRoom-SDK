import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";

import { STORAGE_PREFIX } from "../src/constants.ts";
import * as globals from "../src/globals.ts";
import {
  clearStates,
  fetchStates,
  getRegisteredStates,
  resetRegisteredStates,
  storeStates,
} from "../src/states.ts";
import { StateDataType } from "../src/types/states.ts";
import * as utils from "../src/utils.ts";
import * as version from "../src/version.ts";
import { fetchMock, requestBody } from "./http.ts";
import { mockUser, setupSdk } from "./test-utils.ts";

describe("states", () => {
  beforeEach(() => {
    setupSdk();
    vi.stubGlobal("fetch", fetchMock);
    vi.resetAllMocks();
    // Reset the fetch mock
    fetchMock.mockReset();
  });

  afterEach(() => {
    globals.setCurrentUser(null);
    resetRegisteredStates();
  });

  describe("registerStates", () => {
    it("registers state names", () => {
      globals.registerStates(["test1", "test2"]);
      expect(getRegisteredStates()).toEqual(["test1", "test2"]);
    });

    it("does not register duplicate state names", () => {
      globals.registerStates(["test1", "test2"]);
      globals.registerStates(["test2", "test3"]);
      expect(getRegisteredStates()).toEqual(["test1", "test2", "test3"]);
    });

    it("throws an error if stateNames is not an array", () => {
      expect(() => {
        // @ts-expect-error - Testing runtime error
        globals.registerStates("not an array");
      }).toThrow("stateNames must be an array");
    });
  });

  describe("fetchStates", () => {
    it("fetches states from the backend", async () => {
      globals.setCurrentUser(mockUser);

      // Mock the fetch response
      const mockResponse = {
        status: "success",
        states: [
          { name: "test1", value: "value1", data_type: StateDataType.str },
          { name: "test2", value: "value2", data_type: StateDataType.str },
        ],
      };
      fetchMock.mockResolvedValueOnce(Response.json(mockResponse));

      const result = await fetchStates(["test1", "test2"]);
      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalled();
      const call = fetchMock.mock.calls[0];
      expect(call[0]).toBe("https://api.pumproom.tech/tracker/get_states");
      const opts = call[1];
      expect(opts).toMatchObject({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": "key",
        },
      });
      const body = requestBody(opts.body);
      expect(body.user).toEqual(mockUser);
      expect(body.state_names).toEqual(["test1", "test2"]);
      expect(body.url).toBe(window.location.href);
      expect(body.sdk_version).toBe(version.getVersion());
      expect(body.context).toEqual(
        expect.objectContaining({
          url: window.location.href,
          sdk_version: version.getVersion(),
        }),
      );
    });

    it("throws an error if stateNames is not an array", async () => {
      await expect(async () => {
        // @ts-expect-error - Testing runtime error
        await fetchStates("not an array");
      }).rejects.toThrow("stateNames must be non-empty array of strings");
    });

    it("throws an error if stateNames is an empty array", async () => {
      await expect(async () => {
        await fetchStates([]);
      }).rejects.toThrow("stateNames must be non-empty array of strings");
    });

    it("throws an error if user is not authenticated", async () => {
      globals.setCurrentUser(null);

      await expect(async () => {
        await fetchStates(["test1"]);
      }).rejects.toThrow("User is not authenticated");
    });

    it("throws an error if the fetch request fails", async () => {
      globals.setCurrentUser(mockUser);

      // Mock the fetch response to fail
      fetchMock.mockResolvedValueOnce(
        new Response(null, {
          status: 500,
          statusText: "Internal Server Error",
        }),
      );

      await expect(async () => {
        await fetchStates(["test1"]);
      }).rejects.toThrow("Request error: 500 Internal Server Error");
    });

    it("stores fetched states under the URL captured before the request", async () => {
      globals.setCurrentUser(mockUser);
      const initialUrl = "https://lms.example/course/one";
      const nextUrl = "https://lms.example/course/two";
      const urlSpy = vi.spyOn(utils, "getCurrentNormalizedUrl").mockReturnValue(initialUrl);
      let resolveFetch!: (value: unknown) => void;
      vi.stubGlobal(
        "fetch",
        vi.fn().mockReturnValue(
          new Promise((resolve) => {
            resolveFetch = resolve;
          }),
        ),
      );

      const pending = fetchStates(["test1"]);
      await vi.waitFor(() => expect(global.fetch).toHaveBeenCalled());
      urlSpy.mockReturnValue(nextUrl);
      resolveFetch({
        ok: true,
        json: async () => ({
          status: "success",
          states: [{ name: "test1", value: "value1", data_type: StateDataType.str }],
        }),
      });
      await pending;

      expect(
        localStorage.getItem(`${STORAGE_PREFIX}:${initialUrl}:test1:${mockUser.uid}`),
      ).not.toBeNull();
      expect(localStorage.getItem(`${STORAGE_PREFIX}:${nextUrl}:test1:${mockUser.uid}`)).toBeNull();
    });
  });

  describe("storeStates", () => {
    it("stores states to the backend", async () => {
      globals.setCurrentUser(mockUser);

      // Mock the fetch response
      const mockResponse = {
        status: "success",
        states: [],
      };
      fetchMock.mockResolvedValueOnce(Response.json(mockResponse));

      const states = [
        { name: "test1", value: "value1" },
        { name: "test2", value: "value2" },
      ] as Array<{ name: string; value: boolean | number | string | null }>;
      const result = await storeStates(states);
      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalled();
      const call = fetchMock.mock.calls[0];
      expect(call[0]).toBe("https://api.pumproom.tech/tracker/set_states");
      const opts = call[1];
      expect(opts).toMatchObject({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": "key",
        },
      });
      const body = requestBody(opts.body);
      expect(body.user).toEqual(mockUser);
      expect(body.states).toEqual(states);
      expect(body.url).toBe(window.location.href);
      expect(body.sdk_version).toBe(version.getVersion());
      expect(body.context).toEqual(
        expect.objectContaining({
          url: window.location.href,
          sdk_version: version.getVersion(),
        }),
      );
    });

    it("throws an error if states is not an array", async () => {
      await expect(async () => {
        // @ts-expect-error - Testing runtime error
        await storeStates("not an array");
      }).rejects.toThrow("states parameter must be array of objects");
    });

    it("throws an error if user is not authenticated", async () => {
      globals.setCurrentUser(null);

      await expect(async () => {
        await storeStates([{ name: "test1", value: "value1" }]);
      }).rejects.toThrow("User is not authenticated");
    });
  });

  describe("clearStates", () => {
    it("clears states on the backend", async () => {
      globals.setCurrentUser(mockUser);

      // Mock the fetch response
      const mockResponse = {
        status: "success",
        states: [],
      };
      fetchMock.mockResolvedValueOnce(Response.json(mockResponse));

      const result = await clearStates(["test1", "test2"]);
      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalled();
      const call = fetchMock.mock.calls[0];
      expect(call[0]).toBe("https://api.pumproom.tech/tracker/set_states");
      const opts = call[1];
      expect(opts).toMatchObject({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": "key",
        },
      });
      const body = requestBody(opts.body);
      expect(body.user).toEqual(mockUser);
      expect(body.states).toEqual([
        { name: "test1", value: null },
        { name: "test2", value: null },
      ]);
      expect(body.url).toBe(window.location.href);
      expect(body.sdk_version).toBe(version.getVersion());
      expect(body.context).toEqual(
        expect.objectContaining({
          url: window.location.href,
          sdk_version: version.getVersion(),
        }),
      );
    });

    it("throws an error if stateNames is not an array", async () => {
      await expect(async () => {
        // @ts-expect-error - Testing runtime error
        await clearStates("not an array");
      }).rejects.toThrow("stateNames must be non-empty array of strings");
    });

    it("throws an error if stateNames is an empty array", async () => {
      await expect(async () => {
        await clearStates([]);
      }).rejects.toThrow("stateNames must be non-empty array of strings");
    });
  });
});
