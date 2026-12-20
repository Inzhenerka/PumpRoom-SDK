import { beforeEach, describe, expect, it, vi } from "bun:test";

import { authenticate } from "../src/auth.ts";
import { AUTH_URL } from "../src/constants.ts";
import { setupSdk } from "./test-utils.ts";

// Message used by the validator inside authenticate()
const ALERT_MSG =
  "Некорректный идентификатор пользователя из GetCourse. При встраивании JavaScript-кода включите галочку «Заменять переменные пользователя».";

beforeEach(() => {
  setupSdk(false, "getcourse");
});

describe("GetCourse UID validation", () => {
  it("alerts and throws when id contains curly braces", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    // Ensure no network call happens
    vi.stubGlobal("fetch", vi.fn());

    await expect(authenticate({ identity: { provider: "lms", id: "{user_id}" } })).rejects.toThrow(
      "GetCourse UID validation failed",
    );

    expect(alertSpy).toHaveBeenCalledWith(ALERT_MSG);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("alerts and throws when id is missing", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn());

    await expect(
      // @ts-expect-error - Exercise missing id validation for JavaScript callers.
      authenticate({ identity: { provider: "lms" } }),
    ).rejects.toThrow("GetCourse UID validation failed");

    expect(alertSpy).toHaveBeenCalledWith(ALERT_MSG);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("proceeds to authenticate when id is valid", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const response = { uid: "ok", token: "tok", is_admin: false };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(response) }),
    );

    const user = await authenticate({ identity: { provider: "lms", id: "12345" } });

    expect(alertSpy).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith(AUTH_URL, expect.any(Object));
    expect(user).toEqual(response);
  });
});
