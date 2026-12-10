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
 * Reports that the current user opened the current page
 *
 * PumpRoom enrolls the user in the course the page belongs to and records the opened lesson.
 * A page outside of any course is ignored. Repeating the report is safe.
 *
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
export async function visitPage(): Promise<void> {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    throw new Error("User is not authenticated");
  }
  await getApiClient().visitPage(currentUser);
}
