import type { CollectionMap, CollectionName } from "./Collections.ts";
import type { RecordStore } from "./RecordStore.ts";

/** Maps between an entity and its persisted snapshot. */
export interface SnapshotMapper<S, E> {
  fromSnapshot(snapshot: S): E;
  toSnapshot(entity: E): S;
}

/** Repository over one collection of the {@link RecordStore}. */
export class EntityRepository<C extends CollectionName, E> {
  readonly #store: RecordStore;
  readonly #collection: C;
  readonly #mapper: SnapshotMapper<CollectionMap[C], E>;

  constructor(store: RecordStore, collection: C, mapper: SnapshotMapper<CollectionMap[C], E>) {
    this.#store = store;
    this.#collection = collection;
    this.#mapper = mapper;
  }

  get(id: string): E | undefined {
    const snapshot = this.#store.get(this.#collection, id);
    return snapshot ? this.#mapper.fromSnapshot(snapshot) : undefined;
  }

  /** Whether the id was ever used (deleted records included). */
  known(id: string): boolean {
    return this.#store.knows(this.#collection, id);
  }

  all(): E[] {
    return this.#store.list(this.#collection).map((s) => this.#mapper.fromSnapshot(s));
  }

  save(entity: E): void {
    this.#store.put(
      this.#collection,
      this.#mapper.toSnapshot(entity) as CollectionMap[C] & { id: string },
    );
  }

  remove(id: string): void {
    this.#store.remove(this.#collection, id);
  }
}
