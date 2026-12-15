/** Unit tests for the Calendar sign-in copy helpers (GitHub #35 follow-up). */
import { describe, expect, it } from 'vitest';

import { connectErrorMessage, connectOutcomeMessage } from '../lib/calendar/connect-outcome';
import {
  CalendarAuthError,
  CalendarClientError,
  CalendarNetworkError,
  CalendarRateLimitedError,
  CalendarServerError,
} from '../lib/calendar/errors';

describe('connectOutcomeMessage', () => {
  it('says nothing when the attempt connected', () => {
    expect(connectOutcomeMessage('connected', 'ios')).toBeNull();
  });

  it('explains a missing Google configuration on a device build', () => {
    expect(connectOutcomeMessage('not-configured', 'ios')).toBe(
      'This build has no Google sign-in configured. Add the Google client ids to enable calendar sync.',
    );
  });

  it('points web users at the mobile builds', () => {
    expect(connectOutcomeMessage('not-configured', 'web')).toBe(
      'Calendar sync runs in the iOS and Android builds. It is not available in the web app.',
    );
  });

  it('says nothing for a cancelled or expired sign-in', () => {
    expect(connectOutcomeMessage('signed-out', 'ios')).toBeNull();
    expect(connectOutcomeMessage('reauth-required', 'ios')).toBeNull();
  });
});

describe('connectErrorMessage', () => {
  it('names the authorization failure', () => {
    expect(connectErrorMessage(new CalendarAuthError())).toBe(
      'Google sign-in could not be completed. Please try again.',
    );
  });

  it('names the network failure', () => {
    expect(connectErrorMessage(new CalendarNetworkError())).toBe(
      'Could not reach Google. Check your connection and try again.',
    );
  });

  it('names a server or rate-limit failure', () => {
    expect(connectErrorMessage(new CalendarServerError())).toBe(
      'Google is having trouble right now. Try again shortly.',
    );
    expect(connectErrorMessage(new CalendarRateLimitedError())).toBe(
      'Google is having trouble right now. Try again shortly.',
    );
  });

  it('names a rejected request', () => {
    expect(connectErrorMessage(new CalendarClientError())).toBe('Google rejected the request. Please try again.');
  });

  it('leaves an unknown error to the caller', () => {
    expect(connectErrorMessage(new Error('boom'))).toBeNull();
    expect(connectErrorMessage('not an error')).toBeNull();
  });
});
