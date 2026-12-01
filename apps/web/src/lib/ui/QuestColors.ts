/**
 * Default quest colours in fixed order. Validated with the dataviz palette checks
 * on the dark surface (lightness band, chroma, adjacent CVD ΔE ≥ 10, contrast ≥ 3:1).
 * Yellow is left out on purpose: it would collide with the plumb-gold action colour.
 */
export class QuestColors {
  static readonly PALETTE: readonly string[] = [
    "#338ced",
    "#e76624",
    "#00a888",
    "#9887ef",
    "#e24d8b",
    "#0aac23",
  ];
  static readonly NEUTRAL = "#5d6068";

  static suggest(used: readonly string[]): string {
    return (
      QuestColors.PALETTE.find((c) => !used.includes(c)) ??
      QuestColors.PALETTE[0] ??
      QuestColors.NEUTRAL
    );
  }
}
