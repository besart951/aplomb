/** Ends every switch over a closed value set, so adding a value breaks compilation where it must be handled. */
export class ExhaustiveCheck {
  static never(value: never): never {
    throw new Error(`Unhandled value: ${JSON.stringify(value)}`);
  }
}
