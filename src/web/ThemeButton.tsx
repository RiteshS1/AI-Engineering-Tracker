import type { MouseEvent } from "react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { prefersStillness } from "./motion.ts";

type Theme = "light" | "dark";

function currentTheme(): Theme {
	const chosen = document.documentElement.dataset.theme;
	if (chosen === "light" || chosen === "dark") {
		return chosen;
	}
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeButton() {
	const [theme, setTheme] = useState(currentTheme);
	const other = theme === "dark" ? "light" : "dark";

	const apply = () => {
		document.documentElement.dataset.theme = other;
		flushSync(() => setTheme(other));
	};

	/** The new theme spreads out from the button. Browsers without view transitions just switch. */
	const switchTheme = (event: MouseEvent<HTMLButtonElement>) => {
		if (prefersStillness() || !("startViewTransition" in document)) {
			apply();
		} else {
			const box = event.currentTarget.getBoundingClientRect();
			const x = box.left + box.width / 2;
			const y = box.top + box.height / 2;
			const radius = Math.hypot(
				Math.max(x, window.innerWidth - x),
				Math.max(y, window.innerHeight - y),
			);
			void document
				.startViewTransition(apply)
				.ready.then(() =>
					document.documentElement.animate(
						{ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
						{ duration: 550, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
					),
				);
		}
		try {
			localStorage.setItem("theme", other);
		} catch {
			// Storage is blocked, so the choice lasts until the page is reloaded.
		}
	};

	return (
		<button
			type="button"
			className="icon-button"
			aria-label={`Use ${other} theme`}
			onClick={switchTheme}
		>
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
				{theme === "dark" ? (
					<g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
						<circle cx="12" cy="12" r="4.2" />
						<path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" />
					</g>
				) : (
					<path
						d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"
						fill="none"
						stroke="currentColor"
						strokeWidth="2.2"
						strokeLinejoin="round"
					/>
				)}
			</svg>
		</button>
	);
}
