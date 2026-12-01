import type { Clock } from "./Clock.ts";

const WALL_DIGITS = 15;
const COUNTER_DIGITS = 5;

/**
 * Hybrid logical clock timestamp: wall time + counter + node id. The string form
 * sorts lexicographically in causal order, so it can be compared as text.
 */
export class HybridTimestamp {
  readonly wallMs: number;
  readonly counter: number;
  readonly node: string;

  private constructor(wallMs: number, counter: number, node: string) {
    this.wallMs = wallMs;
    this.counter = counter;
    this.node = node;
  }

  static of(wallMs: number, counter: number, node: string): HybridTimestamp {
    return new HybridTimestamp(wallMs, counter, node);
  }

  static parse(value: string): HybridTimestamp {
    const [wall, counter, ...node] = value.split(":");
    if (wall === undefined || counter === undefined || node.length === 0) {
      throw new Error(`Invalid hybrid timestamp: ${value}`);
    }
    return new HybridTimestamp(Number(wall), Number(counter), node.join(":"));
  }

  static readonly MIN = new HybridTimestamp(0, 0, "0");

  compareTo(other: HybridTimestamp): number {
    const a = this.toString();
    const b = other.toString();
    return a < b ? -1 : a > b ? 1 : 0;
  }

  toString(): string {
    const wall = String(this.wallMs).padStart(WALL_DIGITS, "0");
    const counter = String(this.counter).padStart(COUNTER_DIGITS, "0");
    return `${wall}:${counter}:${this.node}`;
  }
}

/** Issues monotonically increasing {@link HybridTimestamp}s for one device. */
export class HybridClock {
  readonly #clock: Clock;
  readonly #node: string;
  #last: HybridTimestamp;

  constructor(clock: Clock, node: string) {
    this.#clock = clock;
    this.#node = node;
    this.#last = HybridTimestamp.of(0, 0, node);
  }

  get node(): string {
    return this.#node;
  }

  tick(): HybridTimestamp {
    const wall = Math.max(this.#clock.now(), this.#last.wallMs);
    const counter = wall === this.#last.wallMs ? this.#last.counter + 1 : 0;
    this.#last = HybridTimestamp.of(wall, counter, this.#node);
    return this.#last;
  }

  /** Advances past a timestamp seen from another device. */
  observe(remote: HybridTimestamp): void {
    if (remote.wallMs > this.#last.wallMs) {
      this.#last = HybridTimestamp.of(remote.wallMs, remote.counter, this.#node);
    } else if (remote.wallMs === this.#last.wallMs && remote.counter > this.#last.counter) {
      this.#last = HybridTimestamp.of(remote.wallMs, remote.counter, this.#node);
    }
  }
}
