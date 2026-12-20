import { afterEach, beforeEach, expect, it, vi } from "bun:test";

import * as auth from "../src/auth.ts";
import { getApiClientInstance, setApiClientInstance, setConfig } from "../src/globals.ts";
import { type MountedScormTask, mountScormTask } from "../src/scorm/mount.ts";

const actualAuthenticate = auth.authenticate;
const options = {
  apiKey: "key",
  realm: "school",
  url: "https://tasks.example.test/?realm=school",
  taskUid: "task",
  lmsId: "lms",
  scormVersion: "2004" as const,
  timeoutMs: 1000,
};
const user = { uid: "alice", token: "token", is_admin: false };
let container: HTMLDivElement;
let values: Record<string, string>;
let api: Record<string, ReturnType<typeof vi.fn>>;
let mounted: MountedScormTask | undefined;
beforeEach(() => {
  setApiClientInstance(null);
  vi.useFakeTimers();
  values = {
    "cmi.learner_id": "student:42",
    "cmi.learner_name": "Student",
    "cmi.completion_status": "incomplete",
  };
  api = {
    Initialize: vi.fn(() => "true"),
    Terminate: vi.fn(() => "true"),
    GetValue: vi.fn((field: string) => values[field] ?? ""),
    SetValue: vi.fn((field: string, value: string) => {
      values[field] = value;
      return "true";
    }),
    Commit: vi.fn(() => "true"),
    GetLastError: vi.fn(() => "0"),
    GetErrorString: vi.fn(() => "Error"),
  };
  Object.assign(window, { API_1484_11: api });
  vi.spyOn(auth, "authenticate").mockResolvedValue(user);
  container = document.createElement("div");
  document.body.append(container);
});
afterEach(() => {
  mounted?.destroy();
  mounted = undefined;
  setConfig({ apiKey: "key", realm: "test" });
  Reflect.deleteProperty(window, "API_1484_11");
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
function send(type: string, extra = {}) {
  const frame = container.querySelector("iframe")!;
  window.dispatchEvent(
    new MessageEvent("message", {
      origin: "https://tasks.example.test",
      source: frame.contentWindow,
      data: {
        service: "pumproom",
        type,
        payload: { task: { uid: "task" }, instanceContext: { instanceUid: "frame" }, ...extra },
      },
    }),
  );
}
it("authenticates before mounting and forwards saved results to the LMS", async () => {
  const pending = mountScormTask(container, options);
  expect(container.querySelector("iframe")).toBeNull();
  await Promise.resolve();
  expect(auth.authenticate).toHaveBeenCalledWith({
    identity: { provider: "lms", id: "lms:student%3A42", name: "Student" },
  });
  send("onTaskLoaded");
  mounted = await pending;
  send("onTaskResultChanged", {
    taskResult: {
      completion_status: "completed",
      success_status: "passed",
      score: 100,
      progress: 1,
      revision: 1,
      updated_at: null,
    },
  });
  expect(values["cmi.score.raw"]).toBe("100");
  expect(api.Commit).toHaveBeenCalledOnce();
  mounted.destroy();
  mounted.destroy();
  expect(api.Terminate).toHaveBeenCalledOnce();
  expect(container.querySelector("iframe")).toBeNull();
});
it("supports an existing identity mapping", async () => {
  const pending = mountScormTask(container, {
    ...options,
    mapLearner: ({ id }) => ({ provider: "lms", id }),
  });
  await Promise.resolve();
  send("onTaskLoaded");
  mounted = await pending;
  expect(auth.authenticate).toHaveBeenCalledWith({
    identity: { provider: "lms", id: "student:42" },
  });
});
it("forwards embedding callbacks and reports to the LMS before the result callback", async () => {
  const onInit = vi.fn();
  const onTaskLoaded = vi.fn();
  const onTaskSubmitted = vi.fn();
  const onResultReady = vi.fn();
  const onTaskResultChanged = vi.fn(() => {
    expect(api.Commit).toHaveBeenCalledOnce();
  });
  const pending = mountScormTask(container, {
    ...options,
    onInit,
    onTaskLoaded,
    onTaskSubmitted,
    onResultReady,
    onTaskResultChanged,
  });
  await Promise.resolve();
  send("getEnvironment");
  send("onTaskLoaded");
  mounted = await pending;
  send("onTaskSubmitted");
  send("onResultReady", { result: { taskUid: "task" } });
  send("onTaskResultChanged", {
    taskResult: {
      completion_status: "completed",
      success_status: "passed",
      score: 100,
      progress: 1,
      revision: 1,
      updated_at: null,
    },
  });
  for (const callback of [
    onInit,
    onTaskLoaded,
    onTaskSubmitted,
    onResultReady,
    onTaskResultChanged,
  ])
    expect(callback).toHaveBeenCalledOnce();
});
it("keeps result callbacks available after LMS failure and reports async callback errors", async () => {
  const onError = vi.fn<(error: Error) => void>();
  const callbackError = new Error("Callback failed");
  const onTaskResultChanged = vi.fn(async () => {
    throw callbackError;
  });
  const pending = mountScormTask(container, { ...options, onError, onTaskResultChanged });
  await Promise.resolve();
  send("onTaskLoaded");
  mounted = await pending;
  api.Commit.mockReturnValueOnce("false");
  send("onTaskResultChanged", {
    taskResult: {
      completion_status: "completed",
      success_status: "passed",
      score: 100,
      progress: 1,
      revision: 1,
      updated_at: null,
    },
  });
  await Promise.resolve();
  expect(onTaskResultChanged).toHaveBeenCalledOnce();
  expect(onError).toHaveBeenCalledTimes(2);
  expect(onError.mock.calls[0][0].message).toContain("SCORM Commit failed");
  expect(onError).toHaveBeenLastCalledWith(callbackError);
  expect(container.querySelector("iframe")).toBe(mounted.iframe);
});
it("terminates without creating an iframe when authentication fails", async () => {
  vi.mocked(auth.authenticate).mockRejectedValueOnce(new Error("Auth failed"));
  await expect(mountScormTask(container, options)).rejects.toThrow("Auth failed");
  expect(container.children).toHaveLength(0);
  expect(api.Terminate).toHaveBeenCalledOnce();
});
it("does not mount after cancellation during authentication", async () => {
  let resolve!: (value: typeof user) => void;
  vi.mocked(auth.authenticate).mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  const abort = new AbortController();
  const pending = mountScormTask(container, { ...options, signal: abort.signal });
  abort.abort();
  resolve(user);
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(container.children).toHaveLength(0);
  expect(api.Terminate).toHaveBeenCalledOnce();
});
it("cleans up the iframe and SCORM session on readiness timeout", async () => {
  const onError = vi.fn<(error: Error) => void>();
  const pending = mountScormTask(container, { ...options, onError });
  const rejected = expect(pending).rejects.toThrow("timed out");
  await Promise.resolve();
  await vi.advanceTimersByTimeAsync(1000);
  await rejected;
  expect(api.Terminate).toHaveBeenCalledOnce();
  expect(container.children).toHaveLength(0);
});
it("requires a real LMS and matching realm", async () => {
  await expect(mountScormTask(container, { ...options, realm: "other" })).rejects.toThrow("realm");
  expect(api.Initialize).not.toHaveBeenCalled();
  Reflect.deleteProperty(window, "API_1484_11");
  await expect(mountScormTask(container, options)).rejects.toThrow("not accessible");
  expect(auth.authenticate).not.toHaveBeenCalled();
});

it("forwards on-premises backup addresses to the SDK client", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(new Response(JSON.stringify({ is_valid: true, is_admin: false })));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const pending = mountScormTask(container, {
      ...options,
      apiBaseUrl: "https://primary.example/api",
      fallbackApiBaseUrls: ["https://backup.example/api"],
    });
    await Promise.resolve();
    send("onTaskLoaded");
    mounted = await pending;
    await getApiClientInstance()!.verifyToken(user, "school");
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://primary.example/api/integration/verify_token",
      "https://backup.example/api/integration/verify_token",
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("closes SCORM only after authentication fails on every address", async () => {
  vi.mocked(auth.authenticate).mockImplementation(actualAuthenticate);
  const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Primary unavailable"));
  vi.stubGlobal("fetch", fetchMock);
  try {
    await expect(
      mountScormTask(container, {
        ...options,
        apiBaseUrl: "https://primary.example/api",
        fallbackApiBaseUrls: ["https://backup.example/api"],
      }),
    ).rejects.toThrow("Primary unavailable");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(container.querySelector("iframe")).toBeNull();
    expect(api.Terminate).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("starts SCORM through a backup within the original session", async () => {
  vi.mocked(auth.authenticate).mockImplementation(actualAuthenticate);
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockRejectedValueOnce(new TypeError("Primary unavailable"))
    .mockResolvedValueOnce(new Response(JSON.stringify(user)));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const pending = mountScormTask(container, {
      ...options,
      apiBaseUrl: "https://primary.example/api",
      fallbackApiBaseUrls: ["https://backup.example/api"],
    });
    await vi.waitFor(() => expect(container.querySelector("iframe")).not.toBeNull());
    expect(api.Initialize).toHaveBeenCalledTimes(1);
    expect(api.Terminate).not.toHaveBeenCalled();
    send("onTaskLoaded");
    mounted = await pending;
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://primary.example/api/integration/authenticate",
      "https://backup.example/api/integration/authenticate",
    ]);
    expect(auth.authenticate).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
