import { SyncPayload, type StoredRecord } from "@aplomb/core";

/** In-memory stand-in for the HTTP API used in tests (single user). */
export class FakeServer {
  readonly #records = new Map<string, { record: StoredRecord; seq: number }>();
  #seq = 0;
  online = true;

  readonly fetch: typeof fetch = async (input, init) => {
    if (!this.online) throw new TypeError("offline");
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    if (url.pathname === "/api/auth/login" || url.pathname === "/api/auth/signup") {
      return FakeServer.#json({ token: "t", user: { id: "u1", email: body.email, name: "Besi" } });
    }
    if (url.pathname === "/api/auth/logout") return FakeServer.#json({ ok: true });
    if (url.pathname === "/api/sync") {
      const request = SyncPayload.parseRequest(body);
      if (!request) return FakeServer.#json({ error: "invalid" }, 400);
      for (const record of request.records) this.#upsert(record);
      const since = Number(request.since ?? 0);
      const records = [...this.#records.values()].filter((r) => r.seq > since).map((r) => r.record);
      return FakeServer.#json({ cursor: String(this.#seq), records });
    }
    return FakeServer.#json({ error: "not found" }, 404);
  };

  #upsert(record: StoredRecord): void {
    const key = `${record.collection}/${record.id}`;
    const current = this.#records.get(key);
    if (current && current.record.hlc >= record.hlc) return;
    this.#seq += 1;
    this.#records.set(key, { record, seq: this.#seq });
  }

  static #json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
}
