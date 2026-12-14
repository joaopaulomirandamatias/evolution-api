import { configService, Log } from '@config/env.config';

/*
 * Some dependencies print straight to the console, bypassing the Logger and LOG_LEVEL.
 *
 * libsignal (used by Baileys) dumps whole Signal sessions, private keys included:
 *   console.info("Closing session:", session), "Opening session:", "Removing old closed session:"
 *   console.warn("Session already closed", session)
 *
 * The Evolution Logger only uses console.log, so silencing console.info and console.debug
 * does not hide any Evolution log. console.warn and console.error stay on.
 */

const SESSION_CLASS = 'SessionEntry';

function isSignalSession(arg: unknown): boolean {
  return typeof arg === 'object' && arg !== null && arg.constructor?.name === SESSION_CLASS;
}

function redactSignalSessions(args: unknown[]): unknown[] {
  return args.some(isSignalSession) ? args.map((arg) => (isSignalSession(arg) ? `[${SESSION_CLASS}]` : arg)) : args;
}

const noop = () => {};

const debugEnabled = configService.get<Log>('LOG').LEVEL.some((level) => level.trim() === 'DEBUG');

for (const method of ['info', 'debug', 'warn'] as const) {
  if (method !== 'warn' && !debugEnabled) {
    console[method] = noop;
    continue;
  }

  const original = console[method].bind(console);
  console[method] = (...args: unknown[]) => original(...redactSignalSessions(args));
}
