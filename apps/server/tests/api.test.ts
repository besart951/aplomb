import { afterAll, beforeAll, describe, expect, test } from "vite-plus/test";
import { Config } from "../src/config/Config.ts";
import { Server } from "../src/Server.ts";
import { PgliteDatabase } from "./PgliteDatabase.ts";

let server: Server;

beforeAll(async () => {
  server = await Server.create(Config.forTests(), new PgliteDatabase());
});

afterAll(async () => {
  await server.close();
});

async function call(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const init: RequestInit = { method, headers };
  if (body !== undefined) init.body = JSON.stringify(body);
  const response = await server.fetch(new Request(`http://local${path}`, init));
  return { status: response.status, json: await response.json().catch(() => null) };
}

const quest = (id: string, title: string) => ({
  id,
  title,
  milestone: "",
  why: "",
  icon: "◆",
  color: "#338ced",
  status: "active",
  orderKey: "a0",
  createdAt: 0,
  completedAt: null,
});

describe("auth", () => {
  test("sign up, me, log in, log out", async () => {
    const signup = await call("POST", "/api/auth/signup", {
      email: "Besi@Example.ch",
      password: "correct horse battery",
      name: "Besi",
    });
    expect(signup.status).toBe(201);
    expect(signup.json.user.email).toBe("besi@example.ch");
    const me = await call("GET", "/api/auth/me", undefined, signup.json.token);
    expect(me.json.name).toBe("Besi");
    const dup = await call("POST", "/api/auth/signup", {
      email: "besi@example.ch",
      password: "correct horse battery",
      name: "x",
    });
    expect(dup.status).toBe(409);
    const wrong = await call("POST", "/api/auth/login", {
      email: "besi@example.ch",
      password: "nope nope nope",
    });
    expect(wrong.status).toBe(401);
    const login = await call("POST", "/api/auth/login", {
      email: "besi@example.ch",
      password: "correct horse battery",
    });
    expect(login.status).toBe(200);
    await call("POST", "/api/auth/logout", {}, login.json.token);
    expect((await call("GET", "/api/auth/me", undefined, login.json.token)).status).toBe(401);
  });

  test("weak passwords are rejected", async () => {
    expect(
      (await call("POST", "/api/auth/signup", { email: "a@b.ch", password: "short", name: "" }))
        .status,
    ).toBe(400);
  });

  test("login is throttled", async () => {
    let last = 0;
    for (let i = 0; i < 12; i++)
      last = (await call("POST", "/api/auth/login", { email: "x@y.ch", password: "whatever123" }))
        .status;
    expect(last).toBe(429);
  });
});

describe("sync", () => {
  test("push, pull, last writer wins, isolation between users", async () => {
    const a = (
      await call("POST", "/api/auth/signup", {
        email: "a@sync.ch",
        password: "password-a-123",
        name: "A",
      })
    ).json.token;
    const b = (
      await call("POST", "/api/auth/signup", {
        email: "b@sync.ch",
        password: "password-b-123",
        name: "B",
      })
    ).json.token;

    const first = await call(
      "POST",
      "/api/sync",
      {
        since: null,
        records: [
          {
            collection: "quests",
            id: "q1",
            hlc: "000000000001000:00000:dev1",
            deleted: false,
            data: quest("q1", "v1"),
          },
        ],
      },
      a,
    );
    expect(first.status).toBe(200);
    expect(first.json.records).toHaveLength(1);

    const stale = await call(
      "POST",
      "/api/sync",
      {
        since: first.json.cursor,
        records: [
          {
            collection: "quests",
            id: "q1",
            hlc: "000000000000500:00000:dev2",
            deleted: false,
            data: quest("q1", "old"),
          },
        ],
      },
      a,
    );
    expect(stale.json.records).toHaveLength(0);

    const newer = await call(
      "POST",
      "/api/sync",
      {
        since: first.json.cursor,
        records: [
          {
            collection: "quests",
            id: "q1",
            hlc: "000000000002000:00000:dev2",
            deleted: false,
            data: quest("q1", "v2"),
          },
        ],
      },
      a,
    );
    expect(newer.json.records[0].data.title).toBe("v2");

    const full = await call("POST", "/api/sync", { since: null, records: [] }, a);
    expect(full.json.records.map((r: any) => r.data.title)).toEqual(["v2"]);

    const other = await call("POST", "/api/sync", { since: null, records: [] }, b);
    expect(other.json.records).toHaveLength(0);
  });

  test("invalid payloads and anonymous calls are rejected", async () => {
    expect((await call("POST", "/api/sync", { since: null, records: [] })).status).toBe(401);
    const t = (
      await call("POST", "/api/auth/signup", {
        email: "c@sync.ch",
        password: "password-c-123",
        name: "C",
      })
    ).json.token;
    const bad = await call(
      "POST",
      "/api/sync",
      {
        since: null,
        records: [{ collection: "users", id: "x", hlc: "1", deleted: false, data: { id: "x" } }],
      },
      t,
    );
    expect(bad.status).toBe(400);
  });
});

describe("feedback", () => {
  test("feature requests, votes and messages", async () => {
    const t = (
      await call("POST", "/api/auth/signup", {
        email: "f@fb.ch",
        password: "password-f-123",
        name: "F",
      })
    ).json.token;
    const created = await call(
      "POST",
      "/api/feedback",
      { kind: "feature", title: "Dark calendar", body: "please" },
      t,
    );
    expect(created.status).toBe(201);
    const voted = await call("POST", `/api/roadmap/${created.json.id}/vote`, {}, t);
    expect(voted.json.votes).toBe(1);
    expect(voted.json.voted).toBe(true);
    const unvoted = await call("POST", `/api/roadmap/${created.json.id}/vote`, {}, t);
    expect(unvoted.json.votes).toBe(0);
    await call("POST", "/api/feedback", { kind: "message", title: "", body: "Hi!" }, t);
    const messages = await call("GET", "/api/messages", undefined, t);
    expect(messages.json.map((m: any) => m.body)).toEqual(["Hi!"]);
  });

  test("admin replies", async () => {
    const admin = (
      await call("POST", "/api/auth/signup", {
        email: "admin@aplomb.test",
        password: "password-admin-1",
        name: "Admin",
      })
    ).json.token;
    const user = await call("POST", "/api/auth/signup", {
      email: "u@fb.ch",
      password: "password-u-123",
      name: "U",
    });
    expect(
      (
        await call(
          "POST",
          `/api/admin/messages/${user.json.user.id}`,
          { body: "Hello" },
          user.json.token,
        )
      ).status,
    ).toBe(403);
    expect(
      (await call("POST", `/api/admin/messages/${user.json.user.id}`, { body: "Hello" }, admin))
        .status,
    ).toBe(201);
    const messages = await call("GET", "/api/messages", undefined, user.json.token);
    expect(messages.json[0].fromAdmin).toBe(true);
  });
});
