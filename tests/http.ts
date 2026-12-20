import { vi } from "bun:test";

export const fetchMock = vi.fn<(url: string, options: RequestInit) => Promise<Response>>();

export function requestBody(body: RequestInit["body"]): Record<string, unknown> {
  if (typeof body !== "string") throw new Error("Expected a JSON request");
  const data: unknown = JSON.parse(body);
  if (!isObject(data)) throw new Error("Expected a JSON object");
  return data;
}

function isObject(data: unknown): data is Record<string, unknown> {
  return !!data && typeof data === "object" && !Array.isArray(data);
}
