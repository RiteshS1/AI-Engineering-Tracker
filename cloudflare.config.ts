import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

// Site keys and database IDs are public identifiers. Secrets are never set here:
// see .dev.vars.example for local values, and the README for deployed ones.
const environments = {
	production: {
		name: "ai-engineering-tracker",
		databaseId: "7ab55afb-679f-4d81-9c76-12572f602bcd",
		turnstileSiteKey: "0x4AAAAAAHLJuAtmOX7ktwRE",
		hostname: "ai-engineering-tracker.learning-ai.workers.dev",
		rateLimitPrefix: "10",
	},
	staging: {
		name: "ai-engineering-tracker-staging",
		databaseId: "8f344e84-cacf-4d55-96fc-88d66520eb73",
		turnstileSiteKey: "0x4AAAAAAHLJtzgaH5hNB8K_",
		hostname: "ai-engineering-tracker-staging.learning-ai.workers.dev",
		rateLimitPrefix: "20",
	},
	// Local development and tests use Turnstile's always-passes key and a local database.
	local: {
		name: "ai-engineering-tracker-local",
		databaseId: "00000000-0000-4000-8000-000000000000",
		turnstileSiteKey: "1x00000000000000000000AA",
		hostname: "",
		rateLimitPrefix: "30",
	},
};

export default defineConfig(({ mode }) => {
	const environment = mode === "production" || mode === "staging" ? mode : "local";
	const settings = environments[environment];

	return {
		worker: {
			name: settings.name,
			compatibilityDate: "2026-12-17",
			entrypoint,
			// Every request goes through the Worker so the bot check covers the whole site.
			assets: { runWorkerFirst: true, notFoundHandling: "single-page-application" },
			// Request URLs can contain one-time login codes, so per-request logs stay off.
			observability: { enabled: true, logs: { enabled: true, invocationLogs: false } },
			env: {
				ENVIRONMENT: bindings.text<string>(environment),
				ALLOWED_HOSTNAME: bindings.text<string>(settings.hostname),
				TURNSTILE_SITE_KEY: bindings.text<string>(settings.turnstileSiteKey),
				OWNER_GITHUB_ID: bindings.text<string>("119002315"),
				ASSETS: bindings.assets(),
				DB: bindings.d1({ name: settings.name, id: settings.databaseId }),
				LOGIN_LIMIT: bindings.rateLimit({
					namespace: `${settings.rateLimitPrefix}01`,
					simple: { limit: 20, period: 60 },
				}),
				WRITE_LIMIT: bindings.rateLimit({
					namespace: `${settings.rateLimitPrefix}02`,
					simple: { limit: 120, period: 60 },
				}),
				COOKIE_SECRET: bindings.secret(),
				TURNSTILE_SECRET_KEY: bindings.secret(),
				GITHUB_CLIENT_ID: bindings.secret(),
				GITHUB_CLIENT_SECRET: bindings.secret(),
			},
		},
	};
});
