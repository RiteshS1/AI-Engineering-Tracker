import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, ScrollTrigger, useGSAP };

export function prefersStillness(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Runs animations only for people who haven't asked for less motion. */
export function whenMotionIsOk(run: () => void) {
	gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", run);
}

export function scrollToTop() {
	window.scrollTo({ top: 0, behavior: prefersStillness() ? "auto" : "smooth" });
}
