import { Menu, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ScrollTrigger, useGSAP } from "./motion.ts";
import { SearchButton } from "./SearchMenu.tsx";
import { ThemeButton } from "./ThemeButton.tsx";
import { useTracker } from "./tracker.ts";

const SECTIONS = [
	{ id: "ladder", title: "Ladder" },
	{ id: "plan", title: "The plan" },
	{ id: "how", title: "How it works" },
	{ id: "watch", title: "Videos" },
];

/** Tells you which section you're reading, and takes you to the others. */
export function LandingNav() {
	const { account } = useTracker();
	const [reading, setReading] = useState("ladder");
	const [pointed, setPointed] = useState<string | null>(null);
	const [open, setOpen] = useState(false);
	const list = useRef<HTMLUListElement>(null);
	const pill = useRef<HTMLSpanElement>(null);
	const target = pointed ?? reading;

	useGSAP(() => {
		SECTIONS.forEach(({ id }, index) => {
			ScrollTrigger.create({
				trigger: `#${id}`,
				start: "top 45%",
				end: "max",
				onEnter: () => setReading(id),
				onLeaveBack: () => setReading(SECTIONS[index - 1]?.id ?? id),
			});
		});
	});

	useLayoutEffect(() => {
		const place = () => {
			const link = list.current?.querySelector<HTMLElement>(`[data-section="${target}"]`);
			if (link && pill.current) {
				pill.current.style.width = `${link.offsetWidth}px`;
				pill.current.style.transform = `translateX(${link.offsetLeft}px)`;
			}
		};
		place();
		window.addEventListener("resize", place);
		// The links change width when the web font arrives.
		void document.fonts.ready.then(place);
		return () => window.removeEventListener("resize", place);
	}, [target]);

	return (
		<header className={open ? "site-nav open" : "site-nav"}>
			<div className="site-nav-row">
				<Link href="/" className="brand">
					<img src="/favicon.svg" alt="" width="30" height="30" />
					<span>AI Engineering</span>
				</Link>
				<nav aria-label="Main" id="main-nav">
					<span className="nav-pill" ref={pill} aria-hidden="true" />
					<ul ref={list} onPointerLeave={() => setPointed(null)}>
						{SECTIONS.map(({ id, title }) => (
							<li key={id}>
								<a
									href={`#${id}`}
									data-section={id}
									aria-current={reading === id ? "true" : undefined}
									onPointerEnter={() => setPointed(id)}
									onClick={() => setOpen(false)}
								>
									{title}
								</a>
							</li>
						))}
					</ul>
				</nav>
				<div className="site-nav-end">
					<SearchButton />
					<ThemeButton />
					{account ? (
						<Link href="/learn" className="button">
							My course
						</Link>
					) : (
						<a href="/auth/login" className="button">
							Sign in
						</a>
					)}
					<button
						type="button"
						className="icon-button nav-toggle"
						aria-label={open ? "Close the menu" : "Open the menu"}
						aria-expanded={open}
						aria-controls="main-nav"
						onClick={() => setOpen(!open)}
					>
						{open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
					</button>
				</div>
			</div>
			<div className="rungs-read" aria-hidden="true" />
		</header>
	);
}
