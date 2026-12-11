import { describe, it, expect } from 'vitest';
import { getApiErrorMessage } from './apiError';

describe('getApiErrorMessage', () => {
  it('returns the first Zod validation error message when present', () => {
    const error = {
      response: {
        data: {
          message: 'Validation failed',
          errors: [{ field: 'email', message: 'Enter a valid email' }],
        },
      },
    };

    expect(getApiErrorMessage(error)).toBe('Enter a valid email');
  });

  it('returns the backend response message when present', () => {
    const error = {
      response: {
        data: { message: 'Event not found' },
      },
    };

    expect(getApiErrorMessage(error)).toBe('Event not found');
  });

  it('falls back to error.message and then the provided fallback string', () => {
    expect(getApiErrorMessage(new Error('Network Error'))).toBe(
      'Network Error'
    );
    expect(getApiErrorMessage({}, 'Request failed')).toBe('Request failed');
  });
});
