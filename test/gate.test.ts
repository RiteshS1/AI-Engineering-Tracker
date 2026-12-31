import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { ORIGIN, call, cookieValue, humanCookie, mockFetch, resetDatabase } from "./helpers.ts";

const form = { "cf-turnstile-response": "a-token", next: "/" };

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

describe("without passing the check", () => {
	it("sends pages to the check and remembers where to return", async () => {
		const response = await call("/some/page?x=1");
		expect(response.status).toBe(302);
		expect(response.headers.get("Location")).toBe("/verify?next=%2Fsome%2Fpage%3Fx%3D1");
	});

	it.each(["/api/owner", "/api/me", "/api/export"])("refuses %s", async (path) => {
		expect((await call(path)).status).toBe(401);
	});

	it("doesn't start a login", async () => {
		const response = await call("/auth/login");
		expect(response.headers.get("Location")).toBe("/verify?next=%2F");
	});

	it.each([
		["expired", async () => humanCookie(-1)],
		["made for another purpose", async () => humanCookie(60, "oauth")],
		["tampered with", async () => `${await humanCookie()}x`],
		["nonsense", async () => "__Host-human=%%%.###"],
	])("refuses a cookie that is %s", async (_name, makeCookie) => {
		const response = await call("/api/owner", { cookies: [await makeCookie()] });
		expect(response.status).toBe(401);
	});
});

describe("submitting the check", () => {
	it("lets a verified visitor in with a locked-down cookie", async () => {
		const fetchMock = mockFetch(() => Response.json({ success: true }));
		const response = await call("/verify", { method: "POST", form });
		expect(response.status).toBe(303);
		expect(response.headers.get("Set-Cookie")).toMatch(/HttpOnly; Secure; SameSite=Lax/);
		expect(fetchMock).toHaveBeenCalledOnce();

		const cookie = cookieValue(response, "__Host-human") ?? "";
		expect((await call("/api/owner", { cookies: [cookie] })).status).toBe(200);
	});

	it("refuses a token Cloudflare rejects, including reused ones", async () => {
		mockFetch(() => Response.json({ success: false, "error-codes": ["timeout-or-duplicate"] }));
		const response = await call("/verify", { method: "POST", form });
		expect(response.status).toBe(403);
		expect(response.headers.get("Set-Cookie")).toBeNull();
	});

	it("refuses an empty token without asking Cloudflare", async () => {
		const fetchMock = mockFetch(() => Response.json({ success: true }));
		expect((await call("/verify", { method: "POST", form: { next: "/" } })).status).toBe(403);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it.each([
		{ hostname: "evil.example", action: "enter" },
		{ hostname: "tracker.example", action: "other" },
	])("refuses a token issued elsewhere: %o", async (result) => {
		mockFetch(() => Response.json({ success: true, ...result }));
		const response = await call("/verify", {
			method: "POST",
			form,
			env: { ALLOWED_HOSTNAME: "tracker.example" },
		});
		expect(response.status).toBe(403);
	});

	it("stays closed when Cloudflare can't be reached", async () => {
		mockFetch(() => {
			throw new Error("network down");
		});
		const response = await call("/verify", { method: "POST", form });
		expect(response.status).toBe(503);
		expect(response.headers.get("Set-Cookie")).toBeNull();
	});

	it.each([
		"https://evil.example",
		"//evil.example",
		String.raw`/\evil.example`,
		"/\t/evil.example",
		"javascript:alert(1)",
	])("never redirects off the site: %s", async (next) => {
		mockFetch(() => Response.json({ success: true }));
		const response = await call("/verify", { method: "POST", form: { ...form, next } });
		const target = new URL(response.headers.get("Location") ?? "", ORIGIN);
		expect(target.origin).toBe(ORIGIN);
	});

	it("escapes the return address in the page", async () => {
		const response = await call(
			`/verify?next=${encodeURIComponent('/"><script>alert(1)</script>')}`,
		);
		expect(await response.text()).not.toContain("<script>alert(1)");
	});
});

it.each([null, "https://evil.example"])("refuses writes from origin %s", async (origin) => {
	const response = await call("/verify", { method: "POST", form, origin });
	expect(response.status).toBe(403);
	expect(await response.json()).toEqual({ error: "wrong_origin" });
});
