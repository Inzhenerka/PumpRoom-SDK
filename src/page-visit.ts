/**
 * Page visits for PumpRoom SDK
 *
 * This module reports that the current user opened a page of a course taken outside PumpRoom LMS.
 *
 * @module PageVisits
 * @category Courses
 * @experimental
 */

import { getApiClient } from "./api-client.ts";
import { getCurrentUser } from "./globals.ts";

/**
 * Options for {@link visitPage}
 *
 * @category Courses
 * @experimental
 */
export interface VisitPageOptions {
  /**
   * Whether the user finished the lesson of the page
   *
   * By default the opening finishes the lesson. Pass `false` to record the opening only, then call
   * `visitPage({ finished: true })` later, for example at the end of the lesson text.
   * A finished lesson stays finished.
   */
  finished?: boolean;
}

/**
 * Reports that the current user opened the current page
 *
 * PumpRoom enrolls the user in the course the page belongs to and records the opened lesson,
 * which counts as finished unless `finished: false` is passed. A page outside of any course is ignored.
 * Repeating the report is safe.
 *
 * @param options - Whether the opening finishes the lesson
 * @throws Error if the SDK is not initialized, the user is not authenticated or the request fails
 *
 * @category Courses
 * @experimental
 * @example
 * ```typescript
 * await authenticate({ identity: { provider: 'lms', id: 'user123' } });
 * visitPage().catch((error) => console.warn('Page visit was not recorded', error));
 * ```
 */
export async function visitPage(options: VisitPageOptions = {}): Promise<void> {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error("User is not authenticated");
  }
  await getApiClient().visitPage(currentUser, options.finished);
}
