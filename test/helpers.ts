import { applyD1Migrations, createExecutionContext } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { vi } from "vite-plus/test";
import { seal, sha256 } from "../src/worker/crypto.ts";
import app from "../src/worker/index.ts";

export const ORIGIN = "https://tracker.example";
export const OWNER_ID = 119_002_315;

interface TestEnv extends Env {
	TEST_MIGRATIONS: Array<D1Migration>;
}

function isTestEnv(value: Env): value is TestEnv {
	return "TEST_MIGRATIONS" in value;
}

export async function resetDatabase(): Promise<void> {
	if (!isTestEnv(env)) {
		throw new Error("TEST_MIGRATIONS is missing from vitest.config.ts");
	}
	await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
	await env.DB.batch(
		["sessions", "progress", "stage_notes", "users"].map((table) =>
			env.DB.prepare(`DELETE FROM ${table}`),
		),
	);
}

export interface CallOptions {
	method?: string;
	cookies?: Array<string>;
	json?: object;
	form?: Record<string, string>;
	origin?: string | null;
	env?: Partial<Env>;
}

export async function call(path: string, options: CallOptions = {}): Promise<Response> {
	const headers = new Headers();
	if (options.cookies?.length) {
		headers.set("Cookie", options.cookies.join("; "));
	}
	const origin = options.origin === undefined ? ORIGIN : options.origin;
	if (origin) {
		headers.set("Origin", origin);
	}
	let body: BodyInit | null = null;
	if (options.json) {
		headers.set("Content-Type", "application/json");
		body = JSON.stringify(options.json);
	} else if (options.form) {
		body = new URLSearchParams(options.form);
	}
	const request = new Request(new URL(path, ORIGIN), {
		method: options.method ?? "GET",
		headers,
		body,
	});
	return app.fetch(request, { ...env, ...options.env }, createExecutionContext());
}

export async function humanCookie(ttlSeconds = 60, purpose = "human"): Promise<string> {
	return `__Host-human=${await seal(env.COOKIE_SECRET, purpose, [], ttlSeconds)}`;
}

export async function signIn(
	id: number,
	login: string,
	expiresInMs = 60_000,
): Promise<Array<string>> {
	const token = `token-for-${login}`;
	const now = Date.now();
	await env.DB.batch([
		env.DB.prepare(
			"INSERT INTO users (id, login, created_at, last_login_at) VALUES (?, ?, ?, ?)",
		).bind(id, login, now, now),
		env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(
			await sha256(token),
			id,
			now + expiresInMs,
		),
	]);
	return [await humanCookie(), `__Host-session=${token}`];
}

/** Replaces outgoing requests, so tests never reach GitHub or Turnstile. */
export function mockFetch(handler: (url: string, init?: RequestInit) => Response) {
	return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
		const url = String(input);
		return handler(url, init);
	});
}

export function cookieValue(response: Response, name: string): string | undefined {
	return response.headers
		.getSetCookie()
		.find((cookie) => cookie.startsWith(`${name}=`))
		?.split(";")[0];
}
