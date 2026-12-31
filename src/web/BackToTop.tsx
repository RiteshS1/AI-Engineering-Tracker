import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { scrollToTop } from "./motion.ts";

/** Appears once you're well down a page, and steps aside for the footer's own button. */
export function BackToTop() {
	const [shown, setShown] = useState(false);
	useEffect(() => {
		const update = () => {
			const footer = document.querySelector(".site-footer")?.getBoundingClientRect();
			setShown(
				window.scrollY > window.innerHeight && (footer?.top ?? Infinity) > window.innerHeight,
			);
		};
		update();
		window.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		return () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
	}, []);
	return (
		<button
			type="button"
			className={shown ? "to-top shown" : "to-top"}
			aria-label="Back to the top"
			inert={!shown}
			onClick={scrollToTop}
		>
			<ArrowUp size={22} aria-hidden="true" />
		</button>
	);
}
