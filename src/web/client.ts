import type { Account, PublicProgress } from "../shared/types.ts";

export class ApiError extends Error {
	readonly status: number;
	readonly code: string;

	constructor(status: number, code: string) {
		super(code);
		this.status = status;
		this.code = code;
	}
}

async function errorCode(response: Response): Promise<string> {
	try {
		const body: unknown = await response.json();
		if (typeof body === "object" && body !== null && "error" in body) {
			return String(body.error);
		}
	} catch {
		// Not JSON, for example an error page from the network.
	}
	return "unknown";
}

async function getJson<T>(path: string): Promise<T> {
	// Our own Worker sends this, typed with the same shared types.
	// oxlint-disable-next-line typescript/no-unsafe-type-assertion
	return (await (await request(path)).json()) as T;
}

async function request(path: string, init?: RequestInit): Promise<Response> {
	const response = await fetch(path, init);
	if (response.ok) {
		return response;
	}
	const code = await errorCode(response);
	if (code === "check_required") {
		// The bot check lasts 12 hours. Renew it, then come back to the same page.
		const here = window.location.pathname + window.location.search;
		window.location.assign(`/verify?next=${encodeURIComponent(here)}`);
	}
	throw new ApiError(response.status, code);
}

function put(path: string, body: object): Promise<Response> {
	return request(path, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

export const client = {
	owner: () => getJson<PublicProgress>("/api/owner"),
	me: () => getJson<Account | null>("/api/me"),
	setDone: (itemId: string, done: boolean) => put("/api/progress", { itemId, done }),
	saveNote: (stageId: string, body: string) => put("/api/notes", { stageId, body }),
	logout: () => request("/auth/logout", { method: "POST" }),
	deleteAccount: () => request("/api/account", { method: "DELETE" }),
};

export function describeError(error: unknown): string {
	if (error instanceof ApiError) {
		if (error.code === "signed_out") {
			return "You’ve been signed out. Sign in again to save changes.";
		}
		if (error.status === 429) {
			return "Too many changes at once. Wait a minute, then try again.";
		}
	}
	return "That didn’t save. Check your connection and try again.";
}
