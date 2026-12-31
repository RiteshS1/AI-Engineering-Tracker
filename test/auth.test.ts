import { env } from "cloudflare:workers";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { sha256 } from "../src/worker/crypto.ts";
import {
	ORIGIN,
	call,
	cookieValue,
	humanCookie,
	mockFetch,
	resetDatabase,
	signIn,
} from "./helpers.ts";

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

async function startLogin() {
	const human = await humanCookie();
	const response = await call("/auth/login", { cookies: [human] });
	const github = new URL(response.headers.get("Location") ?? "");
	return { github, cookies: [human, cookieValue(response, "__Host-oauth") ?? ""] };
}

function mockGitHub(profile: object = { id: 42, login: "ada" }) {
	return mockFetch((url) =>
		Response.json(url.includes("access_token") ? { access_token: "gh-token" } : profile),
	);
}

async function countRows(table: "users" | "sessions"): Promise<number | null> {
	return env.DB.prepare(`SELECT COUNT(*) AS total FROM ${table}`).first<number>("total");
}

it("asks GitHub for no extra permissions and uses state and PKCE", async () => {
	const { github } = await startLogin();
	expect(github.origin + github.pathname).toBe("https://github.com/login/oauth/authorize");
	expect(github.searchParams.has("scope")).toBe(false);
	expect(github.searchParams.get("state")).toHaveLength(43);
	expect(github.searchParams.get("code_challenge")).toHaveLength(43);
	expect(github.searchParams.get("code_challenge_method")).toBe("S256");
	expect(github.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/auth/callback`);
});

it("signs in and stores only a hash of the session token", async () => {
	const { github, cookies } = await startLogin();
	const fetchMock = mockGitHub();
	const state = github.searchParams.get("state") ?? "";
	const response = await call(`/auth/callback?code=abc&state=${state}`, { cookies });
	expect(response.headers.get("Location")).toBe("/learn");

	const sent: unknown = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
	expect(sent).toHaveProperty("code_verifier");
	const verifier = String(Object.entries(sent ?? {}).find(([key]) => key === "code_verifier")?.[1]);
	expect(await sha256(verifier)).toBe(github.searchParams.get("code_challenge"));

	const session = cookieValue(response, "__Host-session") ?? "";
	const token = session.split("=")[1] ?? "";
	const stored = await env.DB.prepare("SELECT token_hash FROM sessions").first<string>(
		"token_hash",
	);
	expect(token).toHaveLength(43);
	expect(stored).toBe(await sha256(token));

	const me = await call("/api/me", { cookies: [await humanCookie(), session] });
	expect(await me.json()).toMatchObject({ login: "ada", isOwner: false, completed: [] });
});

it("refuses a callback with the wrong state", async () => {
	const { cookies } = await startLogin();
	const fetchMock = mockGitHub();
	const response = await call("/auth/callback?code=abc&state=forged", { cookies });
	expect(response.headers.get("Location")).toBe("/?login=failed");
	expect(fetchMock).not.toHaveBeenCalled();
	expect(await countRows("sessions")).toBe(0);
});

it("refuses a callback this browser didn't start", async () => {
	const { github } = await startLogin();
	const fetchMock = mockGitHub();
	const state = github.searchParams.get("state") ?? "";
	const response = await call(`/auth/callback?code=abc&state=${state}`, {
		cookies: [await humanCookie()],
	});
	expect(response.headers.get("Location")).toBe("/?login=failed");
	expect(fetchMock).not.toHaveBeenCalled();
});

it("fails cleanly when GitHub sends something unexpected", async () => {
	const { github, cookies } = await startLogin();
	mockGitHub({ message: "Bad credentials" });
	const state = github.searchParams.get("state") ?? "";
	const response = await call(`/auth/callback?code=abc&state=${state}`, { cookies });
	expect(response.headers.get("Location")).toBe("/?login=failed");
	expect(await countRows("users")).toBe(0);
});

it("ends the session on the server when signing out", async () => {
	const cookies = await signIn(1, "ada");
	expect((await call("/auth/logout", { method: "POST", cookies })).status).toBe(204);
	const me = await call("/api/me", { cookies });
	expect(await me.json()).toBeNull();
});

it("ignores an expired session", async () => {
	const cookies = await signIn(1, "ada", -1);
	const me = await call("/api/me", { cookies });
	expect(await me.json()).toBeNull();
});
