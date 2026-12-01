import type { Hono, MiddlewareHandler } from "hono";
import { FeedbackKind, FeedbackService } from "../feedback/FeedbackService.ts";
import type { AppEnv } from "./AppEnv.ts";
import type { Controller } from "./Controller.ts";
import { RequestBody } from "./RequestBody.ts";

const UUID = /^[0-9a-f-]{36}$/i;

export class FeedbackController implements Controller {
  readonly #feedback: FeedbackService;

  constructor(feedback: FeedbackService) {
    this.#feedback = feedback;
  }

  register(app: Hono<AppEnv>, requireUser: MiddlewareHandler<AppEnv>): void {
    app.post("/api/feedback", requireUser, async (c) => {
      const body = await RequestBody.object(c);
      const kind = body["kind"];
      const text = RequestBody.string(body, "body").trim();
      if (!FeedbackService.isKind(kind) || (text.length === 0 && kind === FeedbackKind.Message)) {
        return c.json({ error: "Invalid feedback" }, 400);
      }
      const id = await this.#feedback.submit(
        c.get("user").id,
        kind,
        RequestBody.string(body, "title").trim() || kind,
        text,
      );
      return c.json({ id }, 201);
    });

    app.get("/api/roadmap", requireUser, async (c) =>
      c.json(await this.#feedback.roadmap(c.get("user").id)),
    );

    app.post("/api/roadmap/:id/vote", requireUser, async (c) => {
      const id = c.req.param("id");
      if (!UUID.test(id)) return c.json({ error: "Not found" }, 404);
      const item = await this.#feedback.vote(c.get("user").id, id);
      return item ? c.json(item) : c.json({ error: "Not found" }, 404);
    });

    app.get("/api/messages", requireUser, async (c) =>
      c.json(await this.#feedback.messages(c.get("user").id)),
    );

    app.post("/api/admin/messages/:userId", requireUser, async (c) => {
      if (!c.get("user").isAdmin) return c.json({ error: "Forbidden" }, 403);
      const userId = c.req.param("userId");
      const body = RequestBody.string(await RequestBody.object(c), "body").trim();
      if (!UUID.test(userId) || body.length === 0) return c.json({ error: "Invalid reply" }, 400);
      await this.#feedback.reply(userId, body);
      return c.json({ ok: true }, 201);
    });

    app.post("/api/admin/feedback/:id/status", requireUser, async (c) => {
      if (!c.get("user").isAdmin) return c.json({ error: "Forbidden" }, 403);
      const status = RequestBody.string(await RequestBody.object(c), "status");
      if (!FeedbackService.isStatus(status)) return c.json({ error: "Invalid status" }, 400);
      await this.#feedback.setStatus(c.req.param("id"), status);
      return c.json({ ok: true });
    });
  }
}
