import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { videoIds } from "../shared/media.ts";
import { api } from "./api.ts";
import { auth, currentUser } from "./auth.ts";
import { gate, passedGate } from "./gate.ts";
import type { AppEnv } from "./http.ts";

const APP_CSP = [
	"default-src 'none'",
	"script-src 'self'",
	"style-src 'self'",
	"font-src 'self'",
	"img-src 'self'",
	"connect-src 'self'",
	"frame-src https://www.youtube-nocookie.com",
	"form-action 'self'",
	"frame-ancestors 'none'",
	"base-uri 'none'",
].join("; ");

const app = new Hono<AppEnv>();

app.onError((error, c) => {
	console.error("Unhandled error", error.stack ?? String(error));
	return c.json({ error: "server_error" }, 500);
});

app.use(async (c, next) => {
	await next();
	c.header("X-Content-Type-Options", "nosniff");
	c.header("Referrer-Policy", "strict-origin-when-cross-origin");
	c.header("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
	c.header("Cross-Origin-Opener-Policy", "same-origin");
	if (c.env.ENVIRONMENT !== "local") {
		c.header("Strict-Transport-Security", "max-age=31536000");
	}
});

// Browsers send Origin with every write, so this blocks requests made by other sites.
app.use(async (c, next) => {
	const isRead = c.req.method === "GET" || c.req.method === "HEAD";
	if (!isRead && c.req.header("Origin") !== new URL(c.req.url).origin) {
		return c.json({ error: "wrong_origin" }, 403);
	}
	return next();
});

app.use(
	bodyLimit({ maxSize: 32 * 1024, onError: (c) => c.json({ error: "request_too_large" }, 413) }),
);

app.get("/healthz", (c) => c.text("ok"));
app.route("/", gate);

// Nothing below this line is reachable without passing the bot check.
app.use(async (c, next) => {
	if (await passedGate(c)) {
		return next();
	}
	const { pathname, search } = new URL(c.req.url);
	if (pathname.startsWith("/api/") || c.req.method !== "GET") {
		return c.json({ error: "check_required" }, 401);
	}
	const target = pathname.startsWith("/auth/") ? "/" : pathname + search;
	return c.redirect(`/verify?next=${encodeURIComponent(target)}`);
});

app.route("/auth", auth);

app.use("/api/*", async (c, next) => {
	c.set("user", await currentUser(c));
	await next();
	c.header("Cache-Control", "no-store");
});
app.route("/api", api);
app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));

// Video thumbnails come through here, so YouTube only hears from people who press play.
app.get("/thumb/:id", async (c) => {
	const id = c.req.param("id");
	if (!videoIds.has(id)) {
		return c.notFound();
	}
	const image = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, {
		cf: { cacheEverything: true, cacheTtl: 86_400 },
	});
	if (!image.ok) {
		return c.notFound();
	}
	return new Response(image.body, {
		headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=604800" },
	});
});

app.get("*", async (c) => {
	const asset = await c.env.ASSETS.fetch(c.req.raw);
	const response = new Response(asset.body, asset);
	const isPage = response.headers.get("Content-Type")?.startsWith("text/html");
	// The dev server injects inline scripts for hot reload, which this policy would block.
	if (isPage && c.env.ENVIRONMENT !== "local") {
		response.headers.set("Content-Security-Policy", APP_CSP);
	}
	response.headers.set("Cache-Control", isPage ? "private, no-store" : "private, max-age=3600");
	return response;
});

export default app;
