import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { NOTE_MAX_LENGTH } from "../src/shared/roadmap.ts";
import type { CallOptions } from "./helpers.ts";
import { OWNER_ID, call, humanCookie, resetDatabase, signIn } from "./helpers.ts";

const tick = { method: "PUT", json: { itemId: "python/uv", done: true } };
const note = { method: "PUT", json: { stageId: "python", body: "Private thought" } };

beforeEach(resetDatabase);

const writes: Array<[string, CallOptions]> = [
	["/api/progress", tick],
	["/api/notes", note],
	["/api/account", { method: "DELETE" }],
	["/api/export", {}],
];

it.each(writes)("%s needs a signed-in user", async (path, options) => {
	const response = await call(path, { ...options, cookies: [await humanCookie()] });
	expect(response.status).toBe(401);
	expect(await response.json()).toEqual({ error: "signed_out" });
});

it.each(writes.slice(0, 3))("%s refuses other websites", async (path, options) => {
	const cookies = await signIn(1, "ada");
	const response = await call(path, { ...options, cookies, origin: "https://evil.example" });
	expect(response.status).toBe(403);
});

it("saves, repeats safely and undoes a tick", async () => {
	const cookies = await signIn(1, "ada");
	const completed = async () => (await call("/api/me", { cookies })).json();
	await call("/api/progress", { ...tick, cookies });
	expect((await call("/api/progress", { ...tick, cookies })).status).toBe(204);
	expect(await completed()).toMatchObject({ completed: ["python/uv"] });
	await call("/api/progress", { ...tick, json: { itemId: "python/uv", done: false }, cookies });
	expect(await completed()).toMatchObject({ completed: [] });
});

it.each([
	["/api/progress", { itemId: "made/up", done: true }],
	["/api/progress", { itemId: "python/uv", done: "yes" }],
	["/api/progress", { itemId: "python/uv" }],
	["/api/notes", { stageId: "made-up", body: "x" }],
	["/api/notes", { stageId: "python", body: "x".repeat(NOTE_MAX_LENGTH + 1) }],
	["/api/notes", { stageId: "python", body: 5 }],
])("%s refuses invalid input", async (path, json) => {
	const cookies = await signIn(1, "ada");
	expect((await call(path, { method: "PUT", json, cookies })).status).toBe(400);
});

it("refuses oversized requests", async () => {
	const cookies = await signIn(1, "ada");
	const json = { stageId: "python", body: "x".repeat(40_000) };
	expect((await call("/api/notes", { method: "PUT", json, cookies })).status).toBe(413);
});

describe("with two users", () => {
	it("keeps their progress, notes and exports apart", async () => {
		const ada = await signIn(1, "ada");
		const bob = await signIn(2, "bob");
		await call("/api/progress", { ...tick, cookies: ada });
		await call("/api/notes", { ...note, cookies: ada });
		await call("/api/progress", {
			...tick,
			json: { itemId: "python/uv", done: false },
			cookies: bob,
		});

		expect(await (await call("/api/me", { cookies: bob })).json()).toMatchObject({
			completed: [],
			notes: {},
		});
		expect(await (await call("/api/export", { cookies: bob })).text()).not.toContain("Private");
		expect(await (await call("/api/me", { cookies: ada })).json()).toMatchObject({
			completed: ["python/uv"],
			notes: { python: "Private thought" },
		});
	});

	it("deletes one account completely and leaves the other alone", async () => {
		const ada = await signIn(1, "ada");
		const bob = await signIn(2, "bob");
		for (const cookies of [ada, bob]) {
			await call("/api/progress", { ...tick, cookies });
			await call("/api/notes", { ...note, cookies });
		}
		expect((await call("/api/account", { method: "DELETE", cookies: ada })).status).toBe(204);
		const tables = ["sessions", "progress", "stage_notes"];
		const results = await env.DB.batch<{ user_id: number }>(
			tables.map((table) => env.DB.prepare(`SELECT user_id FROM ${table}`)),
		);
		expect(results.map((result) => result.results)).toEqual(tables.map(() => [{ user_id: 2 }]));
		expect(await env.DB.prepare("SELECT id FROM users").first("id")).toBe(2);
	});
});

it("shows the owner's ticks publicly but never their notes", async () => {
	const owner = await signIn(OWNER_ID, "owner");
	await call("/api/progress", { ...tick, cookies: owner });
	await call("/api/notes", { ...note, cookies: owner });
	const response = await call("/api/owner", { cookies: [await humanCookie()] });
	expect(await response.json()).toEqual({ completed: ["python/uv"] });
});
