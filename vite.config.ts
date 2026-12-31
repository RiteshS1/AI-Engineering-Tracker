import workersLint from "@cloudflare/oxlint-config/vite-plus";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
	plugins: [react(), tailwindcss(), cloudflare()],
	resolve: { alias: { "@": fileURLToPath(new URL("src/web", import.meta.url)) } },
	// Small fonts would otherwise become data: URLs, which our security policy blocks.
	build: { assetsInlineLimit: 0 },
	fmt: { useTabs: true },
	lint: {
		extends: [workersLint],
		env: workersLint.env,
		// shadcn generates these files, and `shadcn add` may replace them.
		ignorePatterns: [
			...(workersLint.ignorePatterns ?? []),
			"src/web/components/ui/**",
			"src/web/hooks/**",
		],
		options: { typeAware: true, typeCheck: true },
		overrides: [
			{
				// `import * as entrypoint` lets defineConfig infer the Worker's types.
				// cf only reads the entrypoint's path and doesn't load the module.
				files: ["cloudflare.config.ts"],
				rules: { "import/no-namespace": "off" },
			},
			{
				// Workers Logs captures console output from the Worker.
				files: ["src/**"],
				rules: {
					"no-console": ["error", { allow: ["log", "warn", "error"] }],
				},
			},
		],
	},
});
