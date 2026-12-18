export type EngineErrorCode = 'VALIDATION' | 'NOT_FOUND';

/** Thrown for invalid plans/series/events (VALIDATION) or unknown ground (NOT_FOUND). Lambda maps these to HTTP 400/404. */
export class EngineError extends Error {
  readonly code: EngineErrorCode;
  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
  }
}
