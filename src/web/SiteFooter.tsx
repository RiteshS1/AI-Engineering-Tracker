import { ArrowUp } from "lucide-react";
import type { RefObject } from "react";
import { useRef, useState } from "react";
import { Link } from "wouter";
import { stages } from "../shared/roadmap.ts";
import { gsap, prefersStillness, scrollToTop, useGSAP, whenMotionIsOk } from "./motion.ts";
import { Robot } from "./Robot.tsx";
import { itemPath, useTracker } from "./tracker.ts";

const LETTERS = "AIENGINEER".split("");
const finishedRobot = new Map(stages.map((stage) => [stage.id, 1]));

/**
 * Ten letters for ten modules. The robot stands on the one you're working on, hops to whichever
 * you point at, and each letter opens its module.
 */
function Letters({ robot }: { robot: RefObject<HTMLDivElement | null> }) {
	const { account, next } = useTracker();
	const here = account ? "You’re on" : "Ritesh is on";
	const root = useRef<HTMLElement>(null);
	const current = next
		? stages.findIndex((stage) => next.id.startsWith(`${stage.id}/`))
		: stages.length - 1;
	const [pointed, setPointed] = useState<number | null>(null);
	const spot = pointed ?? current;
	const lastSpot = useRef<number | null>(null);
	const stage = stages[spot];

	const place = (hop: boolean) => {
		const letter = root.current?.querySelectorAll<HTMLElement>(".letter")[spot];
		if (!letter || !robot.current) {
			return;
		}
		const x = letter.offsetLeft + letter.offsetWidth / 2 - robot.current.offsetWidth / 2;
		if (!hop || prefersStillness()) {
			gsap.set(robot.current, { x });
			return;
		}
		gsap
			.timeline({ defaults: { overwrite: "auto" } })
			.to(robot.current, { x, duration: 0.42, ease: "power1.inOut" }, 0)
			.to(robot.current, { y: -46, duration: 0.21, ease: "power2.out" }, 0)
			.to(robot.current, { y: 0, duration: 0.21, ease: "power2.in" }, 0.21)
			// The letter gives a little under the landing.
			.fromTo(
				letter.firstElementChild,
				{ scaleY: 0.86 },
				{ scaleY: 1, duration: 0.6, ease: "elastic.out(1.1, 0.4)" },
				0.4,
			);
	};

	useGSAP(
		() => {
			place(lastSpot.current !== null && lastSpot.current !== spot);
			lastSpot.current = spot;
			const settle = () => place(false);
			window.addEventListener("resize", settle);
			void document.fonts.ready.then(settle);
			return () => window.removeEventListener("resize", settle);
		},
		{ dependencies: [spot], scope: root },
	);

	useGSAP(
		() =>
			whenMotionIsOk(() => {
				gsap.from(".letter > span", {
					y: "-2.2em",
					rotation: (index: number) => (index % 2 ? 14 : -14),
					opacity: 0,
					duration: 1,
					ease: "bounce.out",
					stagger: { each: 0.06, from: "random" },
					scrollTrigger: { trigger: root.current, start: "top 85%", once: true },
				});
			}),
		{ scope: root },
	);

	return (
		<nav className="letters" aria-label="Modules" ref={root}>
			<div className="footer-robot" ref={robot}>
				<p className={spot > 5 ? "robot-says left" : "robot-says"}>
					{pointed === null ? here : `Module ${spot + 1}`}
					<strong>{stage?.shortTitle}</strong>
				</p>
				<Robot progress={finishedRobot} />
			</div>
			<ul onPointerLeave={() => setPointed(null)}>
				{stages.map((candidate, index) => (
					<li key={candidate.id} className={`tone-${index % 5}`}>
						<Link
							href={`/learn/${candidate.id}`}
							className="letter"
							aria-label={`Module ${index + 1}: ${candidate.title}`}
							onPointerEnter={() => setPointed(index)}
							onFocus={() => setPointed(index)}
							onBlur={() => setPointed(null)}
						>
							<span>{LETTERS[index]}</span>
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}

export function SiteFooter() {
	const { account, completed, deleteAccount, next } = useTracker();
	const deleteDialog = useRef<HTMLDialogElement>(null);
	const robot = useRef<HTMLDivElement>(null);

	/** The robot takes off, and the page follows it up. */
	const launch = () => {
		if (prefersStillness()) {
			scrollToTop();
			return;
		}
		gsap
			.timeline()
			.to(robot.current, { y: 12, scaleY: 0.92, transformOrigin: "50% 100%", duration: 0.16 })
			.to(robot.current, {
				y: () => -window.innerHeight * 1.4,
				scaleY: 1,
				duration: 0.8,
				ease: "power2.in",
			})
			.call(scrollToTop, undefined, 0.6)
			.set(robot.current, { y: 0, delay: 1 });
	};
	return (
		<footer className="site-footer">
			<div className="footer-top">
				<div>
					<h2>Fall in love with AI engineering.</h2>
					<p>
						Pick a letter. Each one is a module, and the robot is standing on{" "}
						{account ? "yours" : "Ritesh’s"}.
					</p>
					<div className="footer-buttons">
						<Link href={next ? itemPath(next.id) : "/learn"} className="button big">
							{account && completed.size ? "Keep climbing" : "Start climbing"}
						</Link>
						<a
							className="button big coffee"
							href="https://buymeacoffee.com/riteshs"
							target="_blank"
							rel="noreferrer"
						>
							<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
								<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12.5 3v2.5" />
							</svg>
							Buy me a coffee
						</a>
					</div>
				</div>
				<button type="button" className="launch" onClick={launch}>
					<span>
						<ArrowUp aria-hidden="true" />
					</span>
					Back to the top
				</button>
				<nav aria-label="Course pages">
					<h3>Course</h3>
					<ul>
						<li>
							<Link href="/learn">Overview</Link>
						</li>
						<li>
							<a href="/#plan">The whole plan</a>
						</li>
						<li>
							<Link href="/learn/library">Videos and reading</Link>
						</li>
					</ul>
				</nav>
				<nav aria-label="About Ritesh">
					<h3>Ritesh</h3>
					<ul>
						<li>
							<a href="https://riteshh.in/" target="_blank" rel="noreferrer">
								Portfolio
							</a>
						</li>
						<li>
							<a href="https://github.com/RiteshS1" target="_blank" rel="noreferrer">
								GitHub
							</a>
						</li>
						<li>
							<a
								href="https://github.com/RiteshS1/AI-Engineering-Tracker"
								target="_blank"
								rel="noreferrer"
							>
								Code for this site
							</a>
						</li>
					</ul>
				</nav>
			</div>
			<Letters robot={robot} />
			<div className="footer-end">
				<div className="footer-data">
					<p>
						Signing in saves your GitHub ID, username, progress and notes in a Cloudflare database.
						Your progress and notes are private. Only Ritesh’s progress is public. There’s no
						tracking or advertising. Videos play from YouTube, which receives your IP address when
						you press play.
					</p>
					{account && (
						<p className="actions">
							<a href="/api/export" download>
								Export my data
							</a>
							<button
								type="button"
								className="link danger"
								onClick={() => deleteDialog.current?.showModal()}
							>
								Delete my account
							</button>
						</p>
					)}
				</div>
				<p className="built-by">
					Built with Ramen and Chai by{" "}
					<a href="https://riteshh.in/" target="_blank" rel="noreferrer" className="signature">
						riteshh
					</a>
				</p>
			</div>
			<dialog ref={deleteDialog} className="confirm" aria-labelledby="delete-title">
				<h2 id="delete-title">Delete your account?</h2>
				<p>
					This permanently deletes your progress and notes. Export them first if you want a copy.
				</p>
				<form method="dialog">
					<button type="submit" className="button">
						Keep my account
					</button>
					<button type="submit" className="button danger" onClick={deleteAccount}>
						Delete my account
					</button>
				</form>
			</dialog>
		</footer>
	);
}
