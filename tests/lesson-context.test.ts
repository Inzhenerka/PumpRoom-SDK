import { afterEach, expect, it, vi } from "bun:test";

import { mountTask } from "../src/embed.ts";
import { buildEnvironment } from "../src/environment.ts";
import { setConfig } from "../src/globals.ts";
import { init } from "../src/init.ts";
import type { GetLessonContext, LessonContext } from "../src/types/index.ts";
import { getTestFrame, trustedMessage } from "./test-utils.ts";

const origin = "https://pumproom.inzhenerka-cloud.com";
const lesson: LessonContext = { title: "Loops", text: "Repeat", course: null };
const instanceContext = {
  instanceUid: "chat",
  repoName: "repo",
  taskName: "chat",
  realm: "school",
  tags: undefined,
};
const request = { service: "pumproom", type: "getLesson", payload: { instanceContext } };
const start = (getLessonContext?: GetLessonContext) =>
  init({ apiKey: "key", realm: "school", ...(getLessonContext ? { getLessonContext } : {}) });

afterEach(() => {
  setConfig({ apiKey: "key", realm: "test" });
  vi.restoreAllMocks();
});

const ask = (source: MessageEventSource | null = getTestFrame()) => {
  const { port1, port2 } = new MessageChannel();
  const answer = new Promise<unknown>((resolve) => {
    port1.addEventListener("message", ({ data }) => resolve(data));
    port1.start();
  });
  window.dispatchEvent(
    new MessageEvent("message", { data: request, origin, source, ports: [port2] }),
  );
  return answer.finally(() => port1.close());
};

it("reads the lesson anew for every question and tells which task asks", async () => {
  const getLessonContext = vi
    .fn<GetLessonContext>(() => Promise.resolve({ ...lesson, text: "Repeat more" }))
    .mockReturnValueOnce(lesson);
  start(getLessonContext);
  expect(buildEnvironment().hasLessonContext).toBe(true);
  expect(await ask()).toEqual(lesson);
  expect(await ask()).toEqual({ ...lesson, text: "Repeat more" });
  expect(getLessonContext).toHaveBeenCalledWith(instanceContext);
});

it.each([
  [
    "throws",
    () => {
      throw new Error("No lesson");
    },
  ],
  ["rejects", () => Promise.reject(new Error("No lesson"))],
] as [string, GetLessonContext][])(
  "answers without a lesson when the page %s",
  async (_case, get) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    start(get);
    expect(await ask()).toBeNull();
    expect(console.error).toHaveBeenCalledOnce();
  },
);

it("does not promise a lesson that the page has not set up", async () => {
  start();
  expect(buildEnvironment().hasLessonContext).toBe(false);
  expect(await ask()).toBeNull();
});

it("ignores requests from other origins", async () => {
  const getLessonContext = vi.fn<GetLessonContext>(() => lesson);
  start(getLessonContext);
  window.dispatchEvent(
    trustedMessage({ data: request, origin: "https://evil.example", source: getTestFrame() }),
  );
  expect(getLessonContext).not.toHaveBeenCalled();
});

it("answers a managed frame once, from the page configuration", async () => {
  const getLessonContext = vi.fn<GetLessonContext>(() => lesson);
  start(getLessonContext);
  const container = document.createElement("div");
  document.body.append(container);
  const task = mountTask(container, { url: `${origin}/?realm=school`, user: null });
  expect(await ask(task.iframe.contentWindow)).toEqual(lesson);
  expect(getLessonContext).toHaveBeenCalledOnce();
  task.destroy();
  container.remove();
});
