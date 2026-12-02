import { DayVerdict, ExhaustiveCheck } from "@aplomb/core";
import type { MessageKey } from "#lib/i18n/en.ts";

/** How a daily-minimum verdict looks: never colour alone – always an icon and a label too. */
export class VerdictView {
  static icon(verdict: DayVerdict): string {
    switch (verdict) {
      case DayVerdict.Met:
        return "✓";
      case DayVerdict.Missed:
        return "✕";
      case DayVerdict.Pending:
        return "○";
      case DayVerdict.None:
        return "";
      default:
        return ExhaustiveCheck.never(verdict);
    }
  }

  static label(verdict: DayVerdict): MessageKey {
    switch (verdict) {
      case DayVerdict.Met:
        return "goal.met";
      case DayVerdict.Missed:
        return "goal.missed";
      case DayVerdict.Pending:
        return "goal.pending";
      case DayVerdict.None:
        return "goal.none";
      default:
        return ExhaustiveCheck.never(verdict);
    }
  }

  /** CSS hook (`data-goal`) for the green / red treatment in app.css. */
  static attribute(verdict: DayVerdict): string | undefined {
    return verdict === DayVerdict.None ? undefined : verdict;
  }
}
