/** A boolean UI preference stored on this device (e.g. collapsed sections, FR-15). */
export class LocalFlag {
  readonly #key: string;
  value = $state(false);

  constructor(key: string, fallback: boolean) {
    this.#key = `aplomb.flag.${key}`;
    const stored = localStorage.getItem(this.#key);
    this.value = stored === null ? fallback : stored === "1";
  }

  toggle(): void {
    this.value = !this.value;
    localStorage.setItem(this.#key, this.value ? "1" : "0");
  }
}
