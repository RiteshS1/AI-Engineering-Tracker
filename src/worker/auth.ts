import type { Context } from "hono";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { randomToken, seal, sha256, unseal } from "./crypto.ts";
import { clientIp, cookieOptions } from "./http.ts";
import type { AppContext, AppEnv, User } from "./http.ts";

const SESSION_COOKIE = "session";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const OAUTH_COOKIE = "oauth";
const OAUTH_TTL_SECONDS = 10 * 60;

export async function currentUser(c: AppContext): Promise<User | null> {
	const token = getCookie(c, SESSION_COOKIE, "host");
	if (!token) {
		return null;
	}
	return c.env.DB.prepare(
		`SELECT users.id, users.login FROM sessions
		 JOIN users ON users.id = sessions.user_id
		 WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
	)
		.bind(await sha256(token), Date.now())
		.first<User>();
}

export function clearSessionCookie(c: Context): void {
	deleteCookie(c, SESSION_COOKIE, cookieOptions);
}

async function startSession(c: AppContext, user: User): Promise<void> {
	const token = randomToken();
	const now = Date.now();
	await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO users (id, login, created_at, last_login_at) VALUES (?1, ?2, ?3, ?3)
			 ON CONFLICT (id) DO UPDATE SET login = excluded.login, last_login_at = excluded.last_login_at`,
		).bind(user.id, user.login, now),
		c.env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
		c.env.DB.prepare(
			"INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
		).bind(await sha256(token), user.id, now + SESSION_TTL_SECONDS * 1000),
	]);
	setCookie(c, SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_SECONDS });
}

/** Swaps GitHub's one-time code for a profile. The access token is used once and never stored. */
async function fetchGitHubUser(
	c: AppContext,
	code: string,
	codeVerifier: string,
): Promise<User | null> {
	const signal = AbortSignal.timeout(10_000);
	const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
		method: "POST",
		headers: { Accept: "application/json", "Content-Type": "application/json" },
		body: JSON.stringify({
			client_id: c.env.GITHUB_CLIENT_ID,
			client_secret: c.env.GITHUB_CLIENT_SECRET,
			code,
			code_verifier: codeVerifier,
			redirect_uri: callbackUrl(c),
		}),
		signal,
	});
	const { access_token: accessToken, error } = await tokenResponse.json<{
		access_token?: string;
		error?: string;
	}>();
	if (!accessToken) {
		console.warn("GitHub refused the login code", error ?? tokenResponse.status);
		return null;
	}
	const profileResponse = await fetch("https://api.github.com/user", {
		headers: {
			Accept: "application/vnd.github+json",
			Authorization: `Bearer ${accessToken}`,
			"User-Agent": "AI-Engineering-Tracker",
		},
		signal,
	});
	if (!profileResponse.ok) {
		console.warn("GitHub profile request failed", profileResponse.status);
		return null;
	}
	const profile = await profileResponse.json<{ id?: unknown; login?: unknown }>();
	return typeof profile.id === "number" && typeof profile.login === "string"
		? { id: profile.id, login: profile.login }
		: null;
}

function callbackUrl(c: AppContext): string {
	return new URL("/auth/callback", c.req.url).href;
}

export const auth = new Hono<AppEnv>();

auth.use(async (c, next) => {
	const { success } = await c.env.LOGIN_LIMIT.limit({ key: `auth:${clientIp(c)}` });
	return success ? next() : c.redirect("/?login=busy");
});

auth.get("/login", async (c) => {
	if (c.env.GITHUB_CLIENT_ID === "unset") {
		return c.redirect("/?login=unavailable");
	}
	const state = randomToken();
	const codeVerifier = randomToken();
	setCookie(
		c,
		OAUTH_COOKIE,
		await seal(c.env.COOKIE_SECRET, OAUTH_COOKIE, [state, codeVerifier], OAUTH_TTL_SECONDS),
		{ ...cookieOptions, maxAge: OAUTH_TTL_SECONDS },
	);
	const url = new URL("https://github.com/login/oauth/authorize");
	// No scope is requested, so GitHub only shares the public profile.
	url.search = new URLSearchParams({
		client_id: c.env.GITHUB_CLIENT_ID,
		redirect_uri: callbackUrl(c),
		state,
		code_challenge: await sha256(codeVerifier),
		code_challenge_method: "S256",
	}).toString();
	return c.redirect(url.href);
});

auth.get("/callback", async (c) => {
	const saved = await unseal(c.env.COOKIE_SECRET, OAUTH_COOKIE, getCookie(c, OAUTH_COOKIE, "host"));
	deleteCookie(c, OAUTH_COOKIE, cookieOptions);
	if (c.req.query("error") === "access_denied") {
		return c.redirect("/?login=cancelled");
	}
	const code = c.req.query("code");
	const [state, codeVerifier] = saved ?? [];
	if (!code || !state || !codeVerifier || state !== c.req.query("state")) {
		return c.redirect("/?login=failed");
	}
	try {
		const user = await fetchGitHubUser(c, code, codeVerifier);
		if (!user) {
			return c.redirect("/?login=failed");
		}
		await startSession(c, user);
	} catch (error) {
		console.error("Login failed", String(error));
		return c.redirect("/?login=failed");
	}
	return c.redirect("/learn");
});

auth.post("/logout", async (c) => {
	const token = getCookie(c, SESSION_COOKIE, "host");
	if (token) {
		await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
			.bind(await sha256(token))
			.run();
	}
	clearSessionCookie(c);
	return c.body(null, 204);
});
