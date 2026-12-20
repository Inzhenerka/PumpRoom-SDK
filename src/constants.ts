/**
 * Constants module for PumpRoom SDK
 *
 * This module defines various constants used throughout the SDK,
 * including API URLs, PumpRoom domains, and storage keys.
 *
 * @module Constants
 */

/**
 * Base URL for the PumpRoom API
 *
 * @public
 */
export const API_BASE_URL = "https://api.pumproom.tech";

/** @internal Cloud aliases of the same API; never used for an explicit API address. */
const CLOUD_FALLBACK_API_BASE_URLS = ["https://pumproom-api.inzhenerka-cloud.com"] as const;

/** Normalize and copy the ordered API addresses before changing SDK state. @internal */
export function resolveApiBaseUrls(
  apiBaseUrl?: string,
  fallbackApiBaseUrls?: readonly string[],
): string[] {
  if (fallbackApiBaseUrls !== undefined && !Array.isArray(fallbackApiBaseUrls)) {
    throw new Error("fallbackApiBaseUrls must be an array");
  }
  const fallbacks: readonly string[] =
    fallbackApiBaseUrls ?? (apiBaseUrl === undefined ? CLOUD_FALLBACK_API_BASE_URLS : []);
  const normalized = Array.from(fallbacks, (value, index) => {
    try {
      return normalizeApiBaseUrl(value);
    } catch {
      throw new Error(
        `fallbackApiBaseUrls[${index}] must be a valid HTTP(S) URL without credentials, query, or hash`,
      );
    }
  });
  return [...new Set([normalizeApiBaseUrl(apiBaseUrl ?? API_BASE_URL), ...normalized])];
}

/**
 * Normalizes and validates a PumpRoom API base URL.
 *
 * @param value - HTTP(S) URL, optionally including a path prefix
 * @returns URL without a trailing slash
 * @internal
 */
export function normalizeApiBaseUrl(value: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("apiBaseUrl must be a valid HTTP(S) URL");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("apiBaseUrl must be a valid HTTP(S) URL");
  }
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("apiBaseUrl must be a valid HTTP(S) URL without credentials, query, or hash");
  }
  return url.toString().replace(/\/+$/, "");
}

/**
 * Normalizes and validates an explicit LMS content URL.
 *
 * @param value - Stable HTTP(S) URL identifying the current content
 * @returns URL without query parameters or a fragment
 * @internal
 */
export function normalizePageUrl(value: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("pageUrl must be a valid HTTP(S) URL");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("pageUrl must be a valid HTTP(S) URL");
  }
  if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password) {
    throw new Error("pageUrl must be a valid HTTP(S) URL without credentials");
  }
  url.search = "";
  url.hash = "";
  return url.toString();
}

/**
 * URL for the authentication endpoint
 *
 * @public
 */
export const AUTH_URL = `${API_BASE_URL}/integration/authenticate`;

/**
 * URL for the token verification endpoint
 *
 * @public
 */
export const VERIFY_URL = `${API_BASE_URL}/integration/verify_token`;

/**
 * URL to load states from backend
 *
 * @experimental
 */
export const GET_STATES_URL = `${API_BASE_URL}/tracker/get_states`;

/**
 * URL to store states on backend
 *
 * @experimental
 */
export const SET_STATES_URL = `${API_BASE_URL}/tracker/set_states`;

/**
 * URL to report an opened page
 *
 * @internal
 */
export const VISIT_PAGE_URL = `${API_BASE_URL}/tracker/visit_page`;

/**
 * URL to load course data
 *
 * @experimental
 */
export const LOAD_EXTERNAL_COURSE_URL = `${API_BASE_URL}/external_course/load`;

/** Standard origins used for iframe sizing and opt-in message sender checks. */
export const DEFAULT_TRUSTED_ORIGINS = [
  "https://pumproom.inzhenerka-cloud.com",
  "https://lms.pumproom.tech",
  "https://dev.pumproom.inzhenerka-cloud.com",
  "https://dev-pumproom.inzhenerka-cloud.com",
] as const;

/**
 * Key used for storing user data in localStorage
 *
 * @public
 */
export const USER_STORAGE_KEY = "pumproomUser";

/**
 * Prefix for localStorage keys to avoid conflicts with other applications when storing states
 *
 * @experimental
 */
export const STORAGE_PREFIX = "pumproomState:";

/**
 * Prefix for localStorage keys to avoid conflicts when storing course data
 *
 * @experimental
 */
export const EXTERNAL_COURSE_STORAGE_PREFIX = "pumproomExternalCourse:";
