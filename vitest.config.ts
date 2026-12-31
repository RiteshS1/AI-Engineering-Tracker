import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

const migrations = await readD1Migrations("./migrations");

export default defineConfig({
	plugins: [
		cloudflareTest({
			config: true,
			remoteBindings: false,
			miniflare: {
				bindings: {
					TEST_MIGRATIONS: migrations,
					COOKIE_SECRET: "test-cookie-secret",
					TURNSTILE_SECRET_KEY: "test-turnstile-secret",
					GITHUB_CLIENT_ID: "test-client-id",
					GITHUB_CLIENT_SECRET: "test-client-secret",
				},
			},
		}),
	],
	test: { include: ["test/**/*.test.ts"] },
});
