/**
 * Types module for PumpRoom SDK
 *
 * This module contains all the type definitions used throughout the SDK,
 * including user information, configuration, API interfaces, and state management.
 *
 * @module Types
 * @category Core
 */

export * from "./states.ts";

/**
 * Identity provider names used by PumpRoom
 *
 * These are the authentication providers supported by the PumpRoom platform.
 *
 * @public
 * @category Authentication
 */
export type IdentityProviderType = "lms" | "telegram";

/**
 * Status of a task submission
 *
 * @public
 * @category Callbacks
 */
export type SubmissionStatus = "success" | "fail" | "internal_error";

/**
 * Information about an authenticated user
 *
 * This interface represents a user that has been authenticated with the PumpRoom service.
 *
 * @public
 * @category Authentication
 */
export interface PumpRoomUser {
  /** Unique identifier of the user */
  uid: string;
  /** Authentication token for the user */
  token: string;
  /** Flag indicating whether the user has admin privileges */
  is_admin: boolean;
}

/**
 * Student identity from a Learning Management System (LMS)
 *
 * This interface represents a user identity from an LMS that is used
 * for authentication with the PumpRoom service.
 *
 * @public
 * @category Authentication
 */
export interface LMSIdentityInput {
  /** Identity provider used for authentication. */
  provider: IdentityProviderType;

  /** Additional provider-specific data. */
  provider_extra?: Record<string, unknown> | null;

  /** Unique identifier of the user within LMS. Can be any string. */
  id: string;

  /** Optional display name of the user */
  name?: string | null;

  /** Student language. */
  language?: string | null;

  /** Optional link to avatar */
  photo_url?: string | null;
}

/**
 * Payload containing realm identifier
 *
 * This interface is used as a base for requests that require a realm identifier.
 *
 * @public
 * @category Core
 */
export interface RealmPayload {
  /** Realm identifier that determines the context of the operation */
  realm: string;
}

/**
 * Options for the authenticate function
 *
 * This interface defines the options that can be passed to the authenticate function
 * to specify the user profile information.
 *
 * @public
 * @category Authentication
 */
export interface AuthenticateOptions {
  /** Student identity. */
  identity: LMSIdentityInput;
  /** Cancel authentication without publishing late credentials. */
  signal?: AbortSignal;
}

/**
 * Context information for SDK operations
 *
 * This interface contains context information about the execution environment
 * where the SDK is operating, including LMS kit/lesson identifiers.
 *
 * @public
 * @category Environment
 */
export interface LMSContext {
  /** Optional LMS Kit identifier used for tracking the current course context */
  kitId?: string | null;
  /** Optional LMS program (course) identifier used for tracking the current course context */
  programId?: string | null;
  /** Optional lesson identifier used for tracking the current lesson context */
  lessonId?: string | null;
}
/**
 * Context information for API calls
 *
 * This interface contains context information about the execution environment
 * where the SDK is operating, including LMS kit/lesson identifiers.
 *
 * @public
 * @category States
 * @experimental
 */
export interface LMSContextAPI {
  /** Optional LMS Kit identifier used for tracking the current course context */
  kit_id?: string | null;
  /** Optional LMS program (course) identifier used for tracking the current course context */
  program_id?: string | null;
  /** Optional lesson identifier used for tracking the current lesson context */
  lesson_id?: string | null;
}

/**
 * Input data for authentication call
 *
 * This interface defines the data sent to the authentication endpoint.
 *
 * @private
 * @category Authentication
 */
export interface AuthInput extends RealmPayload {
  /** Student identity. */
  identity: LMSIdentityInput;
  /** LMS context information */
  context?: LMSContextAPI;
  /** Current page URL */
  url?: string | null;
  /** SDK version */
  sdk_version: string;
}

/**
 * Result returned by authentication endpoint
 *
 * This interface defines the data returned by the authentication endpoint
 * when authentication is successful.
 *
 * @public
 * @category Authentication
 */
export interface AuthResult {
  /** Unique identifier of the authenticated user */
  uid: string;
  /** Authentication token for the user */
  token: string;
  /** Flag indicating whether the user has admin privileges */
  is_admin: boolean;
  /** Identity provider used for authentication */
  provider: IdentityProviderType;
  /** List of identity providers available for this user */
  available_providers: IdentityProviderType[];
}

/**
 * Input data for token verification call
 *
 * This interface defines the data sent to the token verification endpoint.
 *
 * @public
 * @category Authentication
 */
export interface VerifyTokenInput extends RealmPayload {
  /** Authentication token to verify */
  token: string;
  /** User ID associated with the token */
  uid: string;
  /** LMS context information */
  context?: LMSContextAPI;
}

/**
 * Result returned by token verification endpoint
 *
 * This interface defines the data returned by the token verification endpoint.
 *
 * @public
 * @category Authentication
 */
export interface VerifyTokenResult {
  /** Flag indicating whether the token is valid */
  is_valid: boolean;
  /** Flag indicating whether the user has admin privileges */
  is_admin: boolean;
}

/**
 * Input data for fetching states
 *
 * @public
 * @category States
 * @experimental
 */
export interface FetchStatesInput {
  /** Authenticated user */
  user: PumpRoomUser;
  /** Names of states to fetch */
  state_names: string[];
  /** LMS context information */
  context?: LMSContextAPI;
  /** Current page URL */
  url?: string | null;
  /** SDK version */
  sdk_version: string;
}

/**
 * Input data for reporting an opened page
 *
 * @internal
 */
export interface PageVisitInput {
  /** Authenticated user */
  user: PumpRoomUser;
  /** Opened page URL */
  url: string;
  /** Whether the learner finished the lesson of the page; the backend assumes `true` when omitted */
  finished?: boolean;
}

/**
 * Input data for storing states
 *
 * @public
 * @category States
 * @experimental
 */
export interface StoreStatesInput {
  /** Authenticated user */
  user: PumpRoomUser;
  /** States to store */
  states: import("./states.ts").State[];
  /** LMS context information */
  context?: LMSContextAPI;
  /** Current page URL */
  url?: string | null;
  /** SDK version */
  sdk_version: string;
}

/**
 * Task data returned for course-related tasks
 *
 * @public
 * @category Courses
 * @experimental
 */
export interface TaskDataOutput {
  /** Unique identifier of the task */
  uid: string;
  /** Display name of the task */
  task_name: string;
  /** Repository name used by the task */
  repo_name: string;
  /** Realm identifier for the task */
  realm: string;
}

/**
 * Course data returned by the course loading endpoint
 *
 * @public
 * @category Courses
 * @experimental
 */
export interface ExternalCourseDataOutput {
  /** Unique identifier of the course */
  uid: string;
  /** Display name of the course */
  visible_name: string;
  /** Course URL */
  url: string;
  /** Flag indicating whether the course is paid */
  is_paid: boolean;
  /** Chat of the course students, otherwise the chat of the realm */
  student_chat_url: string | null;
  /** Support of the realm; absent in responses of older API versions */
  support_url?: string | null;
  /** Optional helper task */
  helper_task: TaskDataOutput | null;
  /** Optional vote task */
  vote_task: TaskDataOutput | null;
}

/**
 * Input data for loading course data
 *
 * @public
 * @category Courses
 * @experimental
 */
export interface LoadExternalCourseDataInput extends RealmPayload {
  /** Current page URL */
  url: string;
  /** LMS context information */
  context: LMSContextAPI;
  /** SDK version */
  sdk_version: string;
}

/**
 * Result returned by the course loading endpoint
 *
 * @public
 * @category Courses
 * @experimental
 */
export interface LoadExternalCourseDataOutput {
  /** Loaded course data or null if not found */
  external_course: ExternalCourseDataOutput | null;
}

/**
 * Callback function type for receiving course data
 *
 * @public
 * @category Courses
 * @experimental
 */
export type ExternalCourseDataCallback = (data: LoadExternalCourseDataOutput) => void;

/**
 * Lessons of a course section, by their titles
 *
 * @public
 * @category Lesson context
 */
export interface CourseSectionContext {
  /** Section title, or null for lessons outside sections */
  title: string | null;
  /** Lesson titles in the order of the course */
  lessons: string[];
}

/**
 * Course of a lesson with its program
 *
 * @public
 * @category Lesson context
 */
export interface CourseContext {
  /** Course title */
  title: string;
  /** Lessons by section, in the order of the course */
  program: CourseSectionContext[];
}

/**
 * Lesson that an AI chat reads together with the learner's question
 *
 * @public
 * @category Lesson context
 */
export interface LessonContext {
  /** Lesson title */
  title: string;
  /**
   * Lesson text, preferably Markdown. Give only what the learner may see now: leave out closed
   * parts and hidden answers. The chat receives the first 60,000 characters.
   */
  text: string;
  /** Course of the lesson with its program, if known */
  course?: CourseContext | null;
  /** Student chat shown on the page: the AI chat gives it when hints do not help */
  student_chat_url?: string | null;
  /** Support shown on the page: the AI chat gives it for problems with access or the platform */
  support_url?: string | null;
}

/**
 * Returns the lesson as it is at the moment of the question, or null to answer without it.
 * The chat waits for about three seconds and then goes on without the lesson.
 *
 * @param instanceContext - The task that asks, to serve only some of the chats on the page
 * @public
 * @category Lesson context
 */
export type GetLessonContext = (
  instanceContext: InstanceContext,
) => LessonContext | null | Promise<LessonContext | null>;

/**
 * Configuration for initializing the SDK
 *
 * This interface defines the configuration options that can be passed
 * to the init function to configure the SDK.
 *
 * @public
 * @category Initialization
 */
export interface PumpRoomConfig {
  /** Exact HTTP(S) origins allowed to send messages from embedded iframes.
   * When omitted, standard PumpRoom origins are trusted. When provided, this list replaces them.
   * Wildcards and URL paths are not allowed.
   */
  trustedOrigins?: string[];
  /** PumpRoom API base URL. May include a path prefix for an on-premises deployment. */
  apiBaseUrl?: string;
  /** Ordered alternative API URLs for the same installation. No health-check requests are sent.
   * When both URL options are omitted, cloud defaults apply. An explicit apiBaseUrl has no implicit fallbacks.
   * An empty array disables fallbacks. All addresses must share data, keys and user tokens.
   */
  fallbackApiBaseUrls?: string[];
  /** Stable URL identifying the current LMS content. Overrides the browser URL when provided. */
  pageUrl?: string;
  /** API key for authenticating with the PumpRoom API */
  apiKey: string;
  /** Realm identifier that determines the context of operations */
  realm: string;
  /**
   * Optional LMS type identifier applied globally for the SDK.
   * When set to 'getcourse', the SDK will validate LMS identifiers
   * to ensure that GetCourse template placeholders were replaced.
   */
  type?: "getcourse";
  /**
   * Flag indicating whether to cache the user in localStorage
   * @defaultValue true
   */
  cacheUser?: boolean;
  /**
   * Minimum height for PumpRoom iframes in pixels
   * @defaultValue 600
   */
  minHeight?: number;
  /**
   * Optional LMS context applied globally for the SDK.
   * Contains identifiers like kit_id, program_id, and lesson_id that will be
   * sent to the API with relevant requests.
   */
  context?: LMSContext;
  /**
   * Gives AI chats embedded in the page the lesson around them, so the learner can ask about "this
   * example". Called for every question; only a chat or an AI helper asks for it.
   */
  getLessonContext?: GetLessonContext;
}

/**
 * Internal configuration used by the SDK
 *
 * This interface extends PumpRoomConfig with default values applied.
 * It is used internally by the SDK.
 *
 * @internal
 * @category Configuration
 */
export interface InternalConfig {
  /** Normalized explicitly configured trusted origins, or undefined to use standard origins. */
  trustedOrigins?: string[];
  /** Normalized PumpRoom API base URL without a trailing slash. */
  apiBaseUrl: string;
  /** Normalized, deduplicated alternative API addresses in priority order. */
  fallbackApiBaseUrls: string[];
  /** Normalized explicit LMS content URL, when configured. */
  pageUrl?: string;
  /** API key for authenticating with the PumpRoom API */
  apiKey: string;
  /** Realm identifier that determines the context of operations */
  realm: string;
  /** Optional LMS type identifier applied globally for the SDK. */
  type?: "getcourse";
  /** Flag indicating whether to cache the user in localStorage */
  cacheUser: boolean;
  /** Minimum height for PumpRoom iframes in pixels */
  minHeight?: number;
  /**
   * Optional LMS context applied globally for the SDK.
   * Contains identifiers like kit_id, program_id, and lesson_id that will be
   * sent to the API with relevant requests.
   */
  context?: LMSContext;
  /** Provides the lesson of the page to its AI chats. */
  getLessonContext?: GetLessonContext;
}

/**
 * Context information for a PumpRoom instance
 *
 * This interface represents the context of a PumpRoom instance,
 * containing identification and metadata used for instance registration and management.
 *
 * @public
 * @category Callbacks
 */
export interface InstanceContext {
  /** Unique identifier for the instance */
  instanceUid: string;
  /** Name of the repository associated with the instance */
  repoName: string;
  /** Name of the task associated with the instance */
  taskName: string;
  /** Realm identifier that determines the context of operations */
  realm: string;
  /** Optional tags associated with the instance */
  tags: string | undefined;
}

/**
 * Callback function type for on initialization
 *
 * @public
 * @category Callbacks
 */
export type OnInitCallback = (data: EnvironmentData) => void | Promise<void>;

/**
 * Callback function type for when a task is loaded
 *
 * @public
 * @category Callbacks
 */
export type OnTaskLoadedCallback = (data: LoadedTaskData) => void | Promise<void>;

/**
 * Callback function type for when a task is submitted
 *
 * @public
 * @category Callbacks
 */
export type OnTaskSubmittedCallback = (data: LoadedTaskData) => void | Promise<void>;

/**
 * Callback function type for when a result is ready
 *
 * @public
 * @category Callbacks
 */
export type OnResultReadyCallback = (data: ResultData) => void | Promise<void>;

/**
 * Payload for fullscreen toggle messages
 *
 * This interface defines the payload structure for messages
 * that toggle the fullscreen state of PumpRoom iframes.
 *
 * @public
 * @category UI
 */
export interface FullscreenParameters {
  /** Flag indicating whether fullscreen mode is active */
  fullscreenState: boolean;
}

/**
 * Status of a task loading process
 *
 * @public
 * @category Callbacks
 */
export type TaskStatus = "loading" | "ready" | "error";

/**
 * Detailed information about a task
 *
 * @public
 * @category Callbacks
 */
export interface TaskDetails {
  /** Unique identifier of the task */
  uid: string;
}

/**
 * Result of a task submission
 *
 * @public
 * @category Callbacks
 */
export interface SubmissionResult {
  /** Unique identifier of the task */
  taskUid: string;
  /** Unique identifier of the submission */
  submissionUid: string;
  /** Status of the submission */
  status: SubmissionStatus;
  /** Optional message about the submission */
  message: string | null;
  /** Optional standard output from the submission */
  stdout: string | null;
}

/**
 * Data provided to callbacks after the SDK receives environment information
 *
 * @public
 * @category Callbacks
 */
export interface EnvironmentData {
  /** Context information about the current instance */
  instanceContext: InstanceContext;
}

/**
 * Data provided to callbacks when a task is loaded
 *
 * @public
 * @category Callbacks
 */
export interface LoadedTaskData {
  /** Context information about the current instance */
  instanceContext: InstanceContext;
  /** Details about the loaded task */
  task: TaskDetails;
}

/**
 * Data provided to callbacks when a result is ready
 *
 * @public
 * @category Callbacks
 */
export interface ResultData {
  /** Context information about the current instance */
  instanceContext: InstanceContext;
  /** Result of the submission */
  result: SubmissionResult;
}

/** Completion states returned by the PumpRoom API. */
export type CompletionStatus = "not_attempted" | "incomplete" | "completed";

/** Success states returned by the PumpRoom API. */
export type SuccessStatus = "unknown" | "passed" | "failed";

/** Persisted learning result from the API. */
export interface TaskResult {
  /** Whether the task has been started or completed. */
  completion_status: CompletionStatus;
  /** Whether the completed work passed the task criteria. */
  success_status: SuccessStatus;
  /** Numeric result from 0 to 100, or null when the task has no meaningful score. */
  score: number | null;
  /** Completion fraction from 0 to 1, or null when progress is not measurable. */
  progress: number | null;
  /** Monotonically increasing revision of the persisted result. */
  revision: number;
  /** ISO timestamp of the last persisted change, or null for an unsaved initial result. */
  updated_at: string | null;
}

export interface TaskResultData extends LoadedTaskData {
  /** Current persisted result, or null when no result is available. */
  taskResult: TaskResult | null;
}

/** Receives the initial result and subsequent changes for the embedded task. */
export type OnTaskResultChangedCallback = (data: TaskResultData) => void | Promise<void>;
