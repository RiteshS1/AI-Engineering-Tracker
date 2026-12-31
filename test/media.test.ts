import { afterEach, expect, it, vi } from "vite-plus/test";
import { videos } from "../src/shared/media.ts";
import { call, humanCookie, mockFetch } from "./helpers.ts";

afterEach(() => vi.restoreAllMocks());

const known = `/thumb/${videos[0]?.youtubeId}`;

it("serves thumbnails for our own videos", async () => {
	const fetched = mockFetch(() => new Response("image", { status: 200 }));
	const response = await call(known, { cookies: [await humanCookie()] });
	expect(response.status).toBe(200);
	expect(response.headers.get("Content-Type")).toBe("image/jpeg");
	expect(fetched).toHaveBeenCalledOnce();
});

it("never fetches anything for an ID that isn't ours", async () => {
	const fetched = mockFetch(() => new Response("image", { status: 200 }));
	const response = await call("/thumb/not-a-video", { cookies: [await humanCookie()] });
	expect(response.status).toBe(404);
	expect(fetched).not.toHaveBeenCalled();
});

it("keeps thumbnails behind the bot check", async () => {
	const response = await call(known);
	expect(response.status).toBe(302);
});
