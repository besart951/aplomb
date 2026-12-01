import { ExhaustiveCheck } from "@aplomb/core";

export const ThemeChoice = {
  System: "system",
  Light: "light",
  Dark: "dark",
} as const;
export type ThemeChoice = (typeof ThemeChoice)[keyof typeof ThemeChoice];

export type Scheme = typeof ThemeChoice.Light | typeof ThemeChoice.Dark;

/**
 * Colour scheme override (Modern Web Guidance "dark mode toggle"): no stored
 * value follows the system; "light"/"dark" pin a scheme. The choice lives in
 * <meta name="color-scheme">, which CSS maps to `color-scheme` on :root.
 */
export class ThemeController {
  static readonly KEY = "color-scheme";

  choice = $state<ThemeChoice>(ThemeChoice.System);
  systemDark = $state(true);
  readonly #media: MediaQueryList;

  constructor() {
    this.#media = matchMedia("(prefers-color-scheme: dark)");
    this.systemDark = this.#media.matches;
    this.choice = ThemeController.#read();
    this.#media.addEventListener("change", (event) => (this.systemDark = event.matches));
    addEventListener("storage", (event) => {
      if (event.key === ThemeController.KEY || event.key === null)
        this.#apply(ThemeController.#read(), false);
    });
  }

  get resolved(): Scheme {
    switch (this.choice) {
      case ThemeChoice.System:
        return this.systemDark ? ThemeChoice.Dark : ThemeChoice.Light;
      case ThemeChoice.Light:
      case ThemeChoice.Dark:
        return this.choice;
      default:
        return ExhaustiveCheck.never(this.choice);
    }
  }

  /**
   * Two-state toggle for the header: switch to the opposite of what is shown.
   * Landing on the system scheme removes the override instead of pinning it.
   */
  toggle(): void {
    const target: Scheme =
      this.resolved === ThemeChoice.Dark ? ThemeChoice.Light : ThemeChoice.Dark;
    const system: Scheme = this.systemDark ? ThemeChoice.Dark : ThemeChoice.Light;
    this.set(target === system ? ThemeChoice.System : target);
  }

  /** Three-state choice for the settings page. */
  set(choice: ThemeChoice): void {
    this.#apply(choice, true);
  }

  #apply(choice: ThemeChoice, persist: boolean): void {
    this.choice = choice;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) meta.content = choice === ThemeChoice.System ? "light dark" : choice;
    if (!persist) return;
    try {
      if (choice === ThemeChoice.System) localStorage.removeItem(ThemeController.KEY);
      else localStorage.setItem(ThemeController.KEY, choice);
    } catch {
      // storage blocked: the scheme still applies for this page
    }
  }

  static #read(): ThemeChoice {
    try {
      const stored = localStorage.getItem(ThemeController.KEY);
      return stored === ThemeChoice.Light || stored === ThemeChoice.Dark
        ? stored
        : ThemeChoice.System;
    } catch {
      return ThemeChoice.System;
    }
  }
}
