import { beforeEach, describe, expect, it, vi } from "bun:test";

import { VISIT_PAGE_URL } from "../src/constants.ts";
import { setCurrentUser } from "../src/globals.ts";
import { visitPage } from "../src/page-visit.ts";
import * as utils from "../src/utils.ts";
import { requestBody } from "./http.ts";
import { mockUser, setupSdk } from "./test-utils.ts";

const PAGE_URL = "https://school.test/members/courses/dbt/intro-1";

describe("visitPage", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    setupSdk();
    setCurrentUser(mockUser);
    fetchMock.mockReset().mockResolvedValue(new Response("null"));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(utils, "getCurrentNormalizedUrl").mockReturnValue(PAGE_URL);
  });

  it("reports the current user and page", async () => {
    await visitPage();
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(VISIT_PAGE_URL);
    expect(requestBody(init?.body)).toEqual({ user: mockUser, url: PAGE_URL });
  });

  it.each([false, true])("passes finished: %p when the page says it", async (finished) => {
    await visitPage({ finished });
    expect(requestBody(fetchMock.mock.calls[0][1]?.body)).toEqual({
      user: mockUser,
      url: PAGE_URL,
      finished,
    });
  });

  it("needs an authenticated user", async () => {
    setCurrentUser(null);
    await expect(visitPage()).rejects.toThrow("User is not authenticated");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("needs a page URL", async () => {
    vi.mocked(utils.getCurrentNormalizedUrl).mockReturnValue(null);
    await expect(visitPage()).rejects.toThrow("Current URL is not available");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes a request failure to the caller", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401, statusText: "Unauthorized" }));
    await expect(visitPage()).rejects.toThrow("Page visit error: 401 Unauthorized");
  });
});
