import { generateKeyBetween } from "fractional-indexing";

interface Ordered {
  readonly orderKey: string;
}

/**
 * Fractional order keys: moving an item changes only that item, so concurrent
 * reorderings on two devices never conflict (FR-10, FR-16).
 */
export class OrderKeys {
  static between(before: string | null, after: string | null): string {
    if (before !== null && after !== null && before >= after) {
      return generateKeyBetween(before, null);
    }
    return generateKeyBetween(before, after);
  }

  static first(items: readonly Ordered[]): string {
    return OrderKeys.between(null, OrderKeys.sorted(items)[0]?.orderKey ?? null);
  }

  static last(items: readonly Ordered[]): string {
    const sorted = OrderKeys.sorted(items);
    return OrderKeys.between(sorted.at(-1)?.orderKey ?? null, null);
  }

  /** Key for inserting at `index` of the sorted list (other items excluding the moved one). */
  static at(items: readonly Ordered[], index: number): string {
    const sorted = OrderKeys.sorted(items);
    const clamped = Math.max(0, Math.min(index, sorted.length));
    return OrderKeys.between(
      sorted[clamped - 1]?.orderKey ?? null,
      sorted[clamped]?.orderKey ?? null,
    );
  }

  static sorted<T extends Ordered>(items: readonly T[]): T[] {
    return [...items].sort((a, b) =>
      a.orderKey < b.orderKey ? -1 : a.orderKey > b.orderKey ? 1 : 0,
    );
  }
}
