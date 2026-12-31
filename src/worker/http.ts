import type { Context } from "hono";
import type { CookieOptions } from "hono/utils/cookie";

export interface User {
	id: number;
	login: string;
}

export interface AppEnv {
	Bindings: Env;
	Variables: { user: User | null };
}

export type AppContext = Context<AppEnv>;

/** Hono adds the __Host- prefix, which pins a cookie to this exact host over HTTPS. */
export const cookieOptions = {
	prefix: "host",
	path: "/",
	secure: true,
	httpOnly: true,
	sameSite: "Lax",
} as const satisfies CookieOptions;

export function clientIp(c: AppContext): string {
	return c.req.header("CF-Connecting-IP") ?? "local";
}

/** Only allows paths on this site, so links can't send people elsewhere after the check. */
export function safePath(value: string | undefined): string {
	if (!value?.startsWith("/")) {
		return "/";
	}
	const base = "https://tracker.invalid";
	const url = URL.parse(value, base);
	return url?.origin === base ? url.pathname + url.search : "/";
}
