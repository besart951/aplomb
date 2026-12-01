export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

/** Factory for {@link Result} values. Expected failures are values, not exceptions. */
export class Results {
  static ok<T>(value: T): Ok<T> {
    return { ok: true, value };
  }

  static okVoid(): Ok<void> {
    return { ok: true, value: undefined };
  }

  static err<E>(error: E): Err<E> {
    return { ok: false, error };
  }
}
