/**
 * Storage module for PumpRoom SDK
 *
 * This module provides utilities for storing and retrieving data
 * from the browser's localStorage, with error handling for environments
 * where localStorage is not available or when parsing fails.
 *
 * @module Storage
 */

import { EXTERNAL_COURSE_STORAGE_PREFIX, STORAGE_PREFIX } from "./constants.ts";
import type { LoadExternalCourseDataOutput, StateOutput } from "./types/index.ts";
import { getCurrentNormalizedUrl } from "./utils.js";

/**
 * Retrieves data from localStorage
 *
 * This function attempts to retrieve and parse JSON data from localStorage.
 * It handles cases where localStorage is not available or when parsing fails.
 *
 * @param key - The key to retrieve data for
 * @returns The parsed data object or null if retrieval or parsing failed
 *
 * @example
 * ```typescript
 * const user = retrieveData('user');
 * ```
 */
export function retrieveData(key: string): unknown {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error("Cache read error", err);
    return null;
  }
}

/**
 * Stores data in localStorage
 *
 * This function attempts to stringify and store data in localStorage.
 * It handles cases where localStorage is not available or when stringification fails.
 *
 * @param key - The key to store data under
 * @param data - The data object to store
 *
 * @example
 * ```typescript
 * storeData('user', { id: 1 });
 * ```
 */
export function storeData(key: string, data: unknown): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error("Cache save error", err);
  }
}

/**
 * Generates a unique key for a state in localStorage
 *
 * @param stateName - Name of the state
 * @param userId - User ID
 * @returns Unique key for the state
 *
 * @experimental
 */
export function generateStateKey(
  stateName: string,
  userId: string,
  pageUrl: string | null = getCurrentNormalizedUrl(),
): string {
  if (!pageUrl) {
    throw new Error("Unable to determine current page URL");
  }
  return `${STORAGE_PREFIX}:${pageUrl}:${stateName}:${userId}`;
}

/**
 * Generates a unique key for course data in localStorage
 *
 * @param pageUrl - Page URL captured when the operation started
 * @returns Unique key for the course data
 *
 * @experimental
 */
export function generateExternalCourseKey(
  pageUrl: string | null = getCurrentNormalizedUrl(),
): string {
  if (!pageUrl) {
    throw new Error("Unable to determine current page URL");
  }
  return `${EXTERNAL_COURSE_STORAGE_PREFIX}:${pageUrl}`;
}

/**
 * Saves states to localStorage
 *
 * @param states - Array of states to save
 * @param userId - User ID
 * @param pageUrl - Page URL captured when the operation started
 *
 * @experimental
 */
export function saveStatesToLocalStorage(
  states: StateOutput[],
  userId: string,
  pageUrl?: string | null,
): void {
  try {
    states.forEach((state) => {
      const key = generateStateKey(state.name, userId, pageUrl);
      localStorage.setItem(key, JSON.stringify(state));
    });
  } catch (error) {
    console.warn("Failed to save states to localStorage:", error);
  }
}

/**
 * Retrieves states from localStorage
 *
 * @param stateNames - Array of state names to retrieve
 * @param userId - User ID
 * @param pageUrl - Page URL captured when the operation started
 * @returns Array of states retrieved from localStorage
 *
 * @experimental
 */
export function getStatesFromLocalStorage(
  stateNames: string[],
  userId: string,
  pageUrl?: string | null,
): StateOutput[] {
  const states: StateOutput[] = [];

  try {
    stateNames.forEach((stateName) => {
      const key = generateStateKey(stateName, userId, pageUrl);
      const stateJson = localStorage.getItem(key);

      if (stateJson) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- The SDK writes StateOutput under this cache key.
        const state = JSON.parse(stateJson) as StateOutput;
        states.push(state);
      }
    });
  } catch (error) {
    console.warn("Failed to retrieve states from localStorage:", error);
  }

  return states;
}

/**
 * Saves course data to localStorage
 *
 * @param data - Course data to store
 * @param pageUrl - Page URL captured when the operation started
 *
 * @experimental
 */
export function saveExternalCourseToLocalStorage(
  data: LoadExternalCourseDataOutput,
  pageUrl?: string | null,
): void {
  try {
    const key = generateExternalCourseKey(pageUrl);
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn("Failed to save course data to localStorage:", error);
  }
}

/**
 * Retrieves course data from localStorage
 *
 * @param pageUrl - Page URL captured when the operation started
 * @returns Cached course data or null if not found
 *
 * @experimental
 */
export function getExternalCourseFromLocalStorage(
  pageUrl?: string | null,
): LoadExternalCourseDataOutput | null {
  try {
    const key = generateExternalCourseKey(pageUrl);
    const cached = localStorage.getItem(key);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- The SDK writes LoadExternalCourseDataOutput under this cache key.
    return cached ? (JSON.parse(cached) as LoadExternalCourseDataOutput) : null;
  } catch (error) {
    console.warn("Failed to retrieve course data from localStorage:", error);
    return null;
  }
}
