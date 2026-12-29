/**
 * Lesson context module for PumpRoom SDK
 *
 * Answers AI chats that ask for the lesson around them before a question.
 *
 * @module LessonContext
 */
import { getConfig } from "./globals.ts";
import { getPumpRoomEventMessage } from "./messaging.ts";
import type { GetLessonContext } from "./types/index.ts";
import type { GetLessonMessage } from "./types/messages.ts";

/**
 * Answers a request with the current lesson. A failure is answered too, so the chat does not wait.
 *
 * @internal
 */
export async function answerLessonRequest(
  { ports: [port] }: MessageEvent,
  { payload }: GetLessonMessage,
  getLessonContext: GetLessonContext | undefined,
): Promise<void> {
  try {
    port?.postMessage((await getLessonContext?.(payload.instanceContext)) ?? null);
  } catch (error) {
    console.error("Error getting the lesson context:", error);
    port?.postMessage(null);
  }
}

function handleLessonMessage(event: MessageEvent): void {
  const request = getPumpRoomEventMessage(event, "getLesson");
  if (request) void answerLessonRequest(event, request, getConfig()?.getLessonContext);
}

/**
 * Sets up a listener for lesson requests from embedded AI chats.
 *
 * @internal
 */
export function setLessonListener(): void {
  window.addEventListener("message", handleLessonMessage);
}
