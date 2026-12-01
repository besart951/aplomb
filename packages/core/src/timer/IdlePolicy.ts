import type { TimeEntry } from "../domain/TimeEntry.ts";
import type { Duration } from "../shared/Duration.ts";

/** Decides when to ask "Still working?" for a forgotten timer (FR-22 decision). */
export class IdlePolicy {
  shouldPrompt(
    running: TimeEntry | undefined,
    lastActivityAt: number,
    now: number,
    threshold: Duration,
  ): boolean {
    if (!running) return false;
    const since = Math.max(running.startedAt, lastActivityAt);
    return now - since >= threshold.ms;
  }
}
