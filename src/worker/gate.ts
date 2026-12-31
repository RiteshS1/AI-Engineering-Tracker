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
	// Cloudflare adds this to every request, so a visitor can quote it if something goes wrong.
	const rayId = c.req.header("CF-Ray");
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
							color-scheme: dark;
						}
						body {
							margin: 0;
							min-height: 100dvh;
							display: flex;
							flex-direction: column;
							background: #000;
							color: #f2f2f2;
							font:
								1rem/1.5 system-ui,
								sans-serif;
						}
						main,
						footer {
							box-sizing: border-box;
							width: 100%;
							max-width: 60rem;
							margin: 0 auto;
							padding: 0 1.5rem;
						}
						main {
							flex: 1;
							padding-top: clamp(4rem, 16vh, 9rem);
						}
						h1 {
							margin: 0 0 0.5rem;
							font-size: clamp(1.75rem, 1.3rem + 2vw, 2.5rem);
							line-height: 1.2;
						}
						h2 {
							margin: 0 0 0.5rem;
							font-size: 1.375rem;
							line-height: 1.3;
						}
						p {
							max-width: 65ch;
							margin: 0 0 1.75rem;
						}
						.problem {
							color: #ff9b9b;
						}
						form {
							min-height: 72px;
						}
						footer {
							padding-bottom: 1.25rem;
							color: #bdbdbd;
							font-size: 0.8125rem;
							text-align: center;
						}
						footer p {
							max-width: none;
							margin: 0;
							padding-top: 1rem;
							border-top: 1px solid #595959;
						}
						footer a {
							color: #8ab8ff;
						}
					</style>
				</head>
				<body>
					<main>
						<h1>AI Engineering Tracker</h1>
						<h2>Checking you’re not a robot</h2>
						<p>
							This keeps bots away from sign-in and saved progress. It usually takes a second, then
							the tracker opens.
						</p>
						${problem ? html`<p class="problem" role="alert">${problem}</p>` : ""}
						<form method="post" action="/verify" id="gate">
							<input type="hidden" name="next" value="${next}" />
							<div
								class="cf-turnstile"
								data-sitekey="${c.env.TURNSTILE_SITE_KEY}"
								data-action="${ACTION}"
								data-callback="onPassed"
								data-theme="dark"
							></div>
						</form>
						<noscript
							><p class="problem">
								This check needs JavaScript. Turn it on and reload the page.
							</p></noscript
						>
					</main>
					<footer>
						<p>
							Bot check by
							<a href="https://www.cloudflare.com/application-services/products/turnstile/"
								>Cloudflare Turnstile</a
							>
							${rayId ? html`<br />Request ID: ${rayId}` : ""}
						</p>
					</footer>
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
