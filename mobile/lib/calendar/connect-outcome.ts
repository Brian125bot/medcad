/**
 * User-facing copy for a Calendar sign-in attempt. Pure, so the screen's
 * decisions are testable under Node: the Expo adapters are device-only and
 * excluded from the coverage gate, but this module is inside it.
 */
import {
  CalendarAuthError,
  CalendarClientError,
  CalendarNetworkError,
  CalendarRateLimitedError,
  CalendarServerError,
} from './errors';
import type { CalendarAuthStatus } from './ports';

const NOT_CONFIGURED_DEVICE =
  'This build has no Google sign-in configured. Add the Google client ids to enable calendar sync.';
const NOT_CONFIGURED_WEB =
  'Calendar sync runs in the iOS and Android builds. It is not available in the web app.';
const AUTH_FAILED = 'Google sign-in could not be completed. Please try again.';
const NETWORK_FAILED = 'Could not reach Google. Check your connection and try again.';
const SERVER_FAILED = 'Google is having trouble right now. Try again shortly.';
const REJECTED = 'Google rejected the request. Please try again.';

/**
 * What to tell the user after a Connect attempt that returned without
 * connecting. Null when there is nothing to report: the attempt connected, or
 * the status box already explains the state (a cancelled or expired sign-in).
 */
export function connectOutcomeMessage(result: CalendarAuthStatus, platform: string): string | null {
  if (result === 'connected') return null;
  if (result === 'not-configured') {
    // The web build has no Google client ids by design, so the cause is the
    // platform, not a missing configuration.
    return platform === 'web' ? NOT_CONFIGURED_WEB : NOT_CONFIGURED_DEVICE;
  }
  return null;
}

/**
 * What to tell the user after a Connect attempt that threw. Null for an
 * unknown error, so the caller keeps its generic message.
 */
export function connectErrorMessage(error: unknown): string | null {
  if (error instanceof CalendarAuthError) return AUTH_FAILED;
  if (error instanceof CalendarNetworkError) return NETWORK_FAILED;
  if (error instanceof CalendarRateLimitedError || error instanceof CalendarServerError) return SERVER_FAILED;
  if (error instanceof CalendarClientError) return REJECTED;
  return null;
}
