import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { html } from "hono/html";
import { randomToken, seal, unseal } from "./crypto.ts";
import { clientIp, cookieOptions, safePath } from "./http.ts";
import type { AppContext, AppEnv } from "./http.ts";

const COOKIE = "human";
const TTL_SECONDS = 12 * 60 * 60;
const ACTION = "enter";

export async function passedGate(c: AppContext): Promise<boolean> {
	return (await unseal(c.env.COOKIE_SECRET, COOKIE, getCookie(c, COOKIE, "host"))) !== null;
}

interface SiteverifyResult {
	success: boolean;
	hostname?: string;
	action?: string;
	"error-codes"?: Array<string>;
}

async function verifyToken(c: AppContext, token: string): Promise<"ok" | "failed" | "unavailable"> {
	if (!token || token.length > 2048) {
		return "failed";
	}
	let result: SiteverifyResult;
	try {
		const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				secret: c.env.TURNSTILE_SECRET_KEY,
				response: token,
				remoteip: c.req.header("CF-Connecting-IP"),
			}),
			signal: AbortSignal.timeout(5000),
		});
		result = await response.json<SiteverifyResult>();
	} catch (error) {
		console.error("Turnstile check unavailable", String(error));
		return "unavailable";
	}
	// Test keys report a placeholder hostname, so this only runs where a real one is set.
	const expectedHost = c.env.ALLOWED_HOSTNAME;
	const matches = !expectedHost || (result.hostname === expectedHost && result.action === ACTION);
	if (result.success && matches) {
		return "ok";
	}
	console.warn("Turnstile check failed", result["error-codes"] ?? "hostname or action mismatch");
	return "failed";
}

function page(c: AppContext, next: string, problem?: string) {
	const nonce = randomToken();
	c.header(
		"Content-Security-Policy",
		[
			"default-src 'none'",
			`script-src 'nonce-${nonce}' 'strict-dynamic'`,
			`style-src 'nonce-${nonce}'`,
			"frame-src https://challenges.cloudflare.com",
			"connect-src 'self'",
			"img-src 'self'",
			"form-action 'self'",
			"frame-ancestors 'none'",
			"base-uri 'none'",
		].join("; "),
	);
	c.header("Cache-Control", "no-store");
	return c.html(
		html`<!doctype html>
			<html lang="en">
				<head>
					<meta charset="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<title>Quick check: AI Engineering Tracker</title>
					<meta
						name="description"
						content="A public roadmap and progress tracker for learning AI engineering by building."
					/>
					<style nonce="${nonce}">
						:root {
							color-scheme: light dark;
							--page: #fff;
							--ink: #17233f;
							--soft: #52607d;
							--alert: #a3213a;
						}
						@media (prefers-color-scheme: dark) {
							:root {
								--page: #141c30;
								--ink: #eef2fb;
								--soft: #aab6d0;
								--alert: #ff9fb0;
							}
						}
						body {
							margin: 0;
							min-height: 100vh;
							display: grid;
							align-content: center;
							background: var(--page);
							color: var(--ink);
							font:
								1.125rem/1.55 system-ui,
								sans-serif;
						}
						main {
							max-width: 34rem;
							padding: 2rem clamp(1.25rem, 6vw, 5rem);
							box-sizing: content-box;
						}
						h1 {
							font-size: 2rem;
							line-height: 1.15;
							margin: 0 0 0.75rem;
							text-wrap: balance;
						}
						p {
							margin: 0 0 1.5rem;
							color: var(--soft);
						}
						.problem {
							color: var(--alert);
						}
						form {
							min-height: 72px;
						}
					</style>
				</head>
				<body>
					<main>
						<h1>Checking you’re not a robot</h1>
						<p>This usually takes a second. Then you’ll see the AI Engineering Tracker.</p>
						${problem ? html`<p class="problem" role="alert">${problem}</p>` : ""}
						<form method="post" action="/verify" id="gate">
							<input type="hidden" name="next" value="${next}" />
							<div
								class="cf-turnstile"
								data-sitekey="${c.env.TURNSTILE_SITE_KEY}"
								data-action="${ACTION}"
								data-callback="onPassed"
								data-theme="auto"
							></div>
						</form>
						<noscript
							><p class="problem">
								This check needs JavaScript. Turn it on and reload the page.
							</p></noscript
						>
					</main>
					<script nonce="${nonce}">
						function onPassed() {
							document.getElementById("gate").submit();
						}
					</script>
					<script
						nonce="${nonce}"
						src="https://challenges.cloudflare.com/turnstile/v0/api.js"
						async
						defer
					></script>
				</body>
			</html>`,
	);
}

export const gate = new Hono<AppEnv>();

gate.get("/verify", async (c) => {
	const next = safePath(c.req.query("next"));
	return (await passedGate(c)) ? c.redirect(next) : page(c, next);
});

gate.post("/verify", async (c) => {
	const form = await c.req.formData();
	const next = safePath(String(form.get("next") ?? "/"));
	const { success: allowed } = await c.env.LOGIN_LIMIT.limit({ key: `verify:${clientIp(c)}` });
	if (!allowed) {
		c.status(429);
		return page(c, next, "Too many attempts. Wait a minute, then try again.");
	}
	const outcome = await verifyToken(c, String(form.get("cf-turnstile-response") ?? ""));
	if (outcome === "unavailable") {
		c.status(503);
		return page(c, next, "The check couldn’t be completed. Try again in a moment.");
	}
	if (outcome === "failed") {
		c.status(403);
		return page(c, next, "That check didn’t pass or it expired. Try it again below.");
	}
	setCookie(c, COOKIE, await seal(c.env.COOKIE_SECRET, COOKIE, [], TTL_SECONDS), {
		...cookieOptions,
		maxAge: TTL_SECONDS,
	});
	return c.redirect(next, 303);
});
