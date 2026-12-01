import { ExhaustiveCheck, Locale } from "@aplomb/core";

/** Each language is named in its own language (render with `lang`, WCAG 3.1.2). */
export class LanguageNames {
  static native(locale: Locale): string {
    switch (locale) {
      case Locale.En:
        return "English";
      case Locale.DeCh:
        return "Deutsch (Schweiz)";
      default:
        return ExhaustiveCheck.never(locale);
    }
  }

  static short(locale: Locale): string {
    switch (locale) {
      case Locale.En:
        return "EN";
      case Locale.DeCh:
        return "DE";
      default:
        return ExhaustiveCheck.never(locale);
    }
  }
}
