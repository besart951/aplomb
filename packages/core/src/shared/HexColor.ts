const HEX = /^#[0-9a-f]{6}$/i;

/** A `#rrggbb` colour. */
export class HexColor {
  readonly value: string;

  private constructor(value: string) {
    this.value = value.toLowerCase();
  }

  static parse(value: string): HexColor | null {
    return HEX.test(value) ? new HexColor(value) : null;
  }

  static of(value: string): HexColor {
    const color = HexColor.parse(value);
    if (!color) throw new Error(`Invalid colour: ${value}`);
    return color;
  }

  toString(): string {
    return this.value;
  }
}
