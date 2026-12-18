import type { ApiError } from '@cleanair/contracts';

export class RequestError extends Error {
  constructor(
    readonly code: Exclude<ApiError['error']['code'], 'INTERNAL'>,
    message: string,
  ) {
    super(message);
  }
}
