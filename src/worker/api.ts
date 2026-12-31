import { Hono } from "hono";
import { NOTE_MAX_LENGTH, itemIds, stageIds } from "../shared/roadmap.ts";
import type { Account, PublicProgress } from "../shared/types.ts";
import { clearSessionCookie } from "./auth.ts";
import type { AppEnv, User } from "./http.ts";

async function completedItems(db: D1Database, userId: number): Promise<Array<string>> {
	const { results } = await db
		.prepare("SELECT item_id FROM progress WHERE user_id = ? ORDER BY completed_at")
		.bind(userId)
		.all<{ item_id: string }>();
	return results.map((row) => row.item_id);
}

export const api = new Hono<AppEnv>();

api.get("/owner", async (c) => {
	const ownerId = Number(c.env.OWNER_GITHUB_ID);
	return c.json<PublicProgress>({ completed: await completedItems(c.env.DB, ownerId) });
});

api.get("/me", async (c) => {
	const user = c.get("user");
	if (!user) {
		return c.json<Account | null>(null);
	}
	const [completed, notes] = await Promise.all([
		completedItems(c.env.DB, user.id),
		c.env.DB.prepare("SELECT stage_id, body FROM stage_notes WHERE user_id = ?")
			.bind(user.id)
			.all<{ stage_id: string; body: string }>(),
	]);
	return c.json<Account | null>({
		login: user.login,
		isOwner: String(user.id) === c.env.OWNER_GITHUB_ID,
		completed,
		notes: Object.fromEntries(notes.results.map((note) => [note.stage_id, note.body])),
	});
});

/** Everything below belongs to the signed-in user, and only ever touches their own rows. */
const account = new Hono<{ Bindings: Env; Variables: { user: User } }>();

account.use(async (c, next) => {
	if (!c.get("user")) {
		return c.json({ error: "signed_out" }, 401);
	}
	if (c.req.method !== "GET") {
		const { success } = await c.env.WRITE_LIMIT.limit({ key: String(c.get("user").id) });
		if (!success) {
			return c.json({ error: "too_many_requests" }, 429);
		}
	}
	return next();
});

account.put("/progress", async (c) => {
	const body = await c.req.json<unknown>().catch(() => null);
	const { itemId, done } = (body ?? {}) as { itemId?: unknown; done?: unknown };
	if (typeof itemId !== "string" || !itemIds.has(itemId) || typeof done !== "boolean") {
		return c.json({ error: "invalid_request" }, 400);
	}
	const statement = done
		? c.env.DB.prepare(
				`INSERT INTO progress (user_id, item_id, completed_at) VALUES (?, ?, ?)
				 ON CONFLICT DO NOTHING`,
			).bind(c.get("user").id, itemId, Date.now())
		: c.env.DB.prepare("DELETE FROM progress WHERE user_id = ? AND item_id = ?").bind(
				c.get("user").id,
				itemId,
			);
	await statement.run();
	return c.body(null, 204);
});

account.put("/notes", async (c) => {
	const payload = await c.req.json<unknown>().catch(() => null);
	const { stageId, body } = (payload ?? {}) as { stageId?: unknown; body?: unknown };
	if (
		typeof stageId !== "string" ||
		!stageIds.has(stageId) ||
		typeof body !== "string" ||
		body.length > NOTE_MAX_LENGTH
	) {
		return c.json({ error: "invalid_request" }, 400);
	}
	const statement = body.trim()
		? c.env.DB.prepare(
				`INSERT INTO stage_notes (user_id, stage_id, body, updated_at) VALUES (?, ?, ?, ?)
				 ON CONFLICT (user_id, stage_id)
				 DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
			).bind(c.get("user").id, stageId, body, Date.now())
		: c.env.DB.prepare("DELETE FROM stage_notes WHERE user_id = ? AND stage_id = ?").bind(
				c.get("user").id,
				stageId,
			);
	await statement.run();
	return c.body(null, 204);
});

account.get("/export", async (c) => {
	const userId = c.get("user").id;
	const [profile, progress, notes] = await c.env.DB.batch([
		c.env.DB.prepare("SELECT id, login, created_at, last_login_at FROM users WHERE id = ?").bind(
			userId,
		),
		c.env.DB.prepare(
			"SELECT item_id, completed_at FROM progress WHERE user_id = ? ORDER BY completed_at",
		).bind(userId),
		c.env.DB.prepare("SELECT stage_id, body, updated_at FROM stage_notes WHERE user_id = ?").bind(
			userId,
		),
	]);
	c.header("Content-Disposition", 'attachment; filename="ai-engineering-tracker.json"');
	return c.json({
		profile: profile?.results[0],
		progress: progress?.results,
		notes: notes?.results,
	});
});

account.delete("/account", async (c) => {
	const userId = c.get("user").id;
	await c.env.DB.batch(
		[
			"DELETE FROM sessions WHERE user_id = ?",
			"DELETE FROM progress WHERE user_id = ?",
			"DELETE FROM stage_notes WHERE user_id = ?",
			"DELETE FROM users WHERE id = ?",
		].map((sql) => c.env.DB.prepare(sql).bind(userId)),
	);
	clearSessionCookie(c);
	return c.body(null, 204);
});

api.route("/", account);
