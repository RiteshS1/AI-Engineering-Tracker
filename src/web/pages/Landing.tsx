import { BookOpen, Hammer, MessagesSquare } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { videos } from "../../shared/media.ts";
import { phases, stages } from "../../shared/roadmap.ts";
import { BackToTop } from "../BackToTop.tsx";
import { LandingNav } from "../LandingNav.tsx";
import { VideoPlayer } from "../Media.tsx";
import { gsap, ScrollTrigger, useGSAP, whenMotionIsOk } from "../motion.ts";
import { Robot } from "../Robot.tsx";
import { SiteFooter } from "../SiteFooter.tsx";
import { stageOf, useTracker } from "../tracker.ts";

const HEADLINE = "From zero to AI engineer, one project at a time".split(" ");
const featured = new Set(["LPZh9BOjkQs", "D7_ipDqhtwk", "GL0XhAj5LPE"]);

const steps = [
	{
		title: "Learn",
		Icon: BookOpen,
		text: "Short lessons with one idea each, the usual mistake, and something small to try.",
	},
	{
		title: "Build",
		Icon: Hammer,
		text: "One project, split into small tasks. Each becomes its own public repo, with tests.",
	},
	{
		title: "Explain",
		Icon: MessagesSquare,
		text: "Three interview questions per module, answered out loud and without notes.",
	},
];

/** On arrival the robot climbs to the top, fully built, then drops to the rung you're on. */
function useClimb(start: number) {
	const [rung, setRung] = useState(start);
	const [climbing, setClimbing] = useState(
		() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const [height, setHeight] = useState(climbing ? 0 : start);
	useEffect(() => {
		if (!climbing) {
			return;
		}
		const timer = setTimeout(
			() => {
				if (height < stages.length) {
					setHeight(height + 1);
				} else {
					setHeight(start);
					setClimbing(false);
				}
			},
			height === 0 ? 1200 : height === stages.length ? 1100 : 210,
		);
		return () => clearTimeout(timer);
	}, [climbing, height, start]);
	const pick = (next: number) => {
		setClimbing(false);
		setRung(next);
		setHeight(next);
	};
	return { rung, height, pick };
}

function Ladder() {
	const { account, next, completed } = useTracker();
	const nextStage = next && stageOf(next.id);
	const start = nextStage ? stages.indexOf(nextStage) + 1 : stages.length;
	const { rung, height, pick } = useClimb(start);
	const stage = stages[rung - 1] ?? stages[0];
	const built = new Map(stages.map((candidate, index) => [candidate.id, index < height ? 1 : 0]));

	const root = useRef<HTMLElement>(null);

	// The ladder builds itself from the ground up, then the robot climbs it.
	useGSAP(
		() =>
			whenMotionIsOk(() => {
				gsap
					.timeline()
					.from("h1 span", {
						yPercent: 90,
						rotation: 7,
						opacity: 0,
						duration: 0.7,
						ease: "back.out(1.8)",
						stagger: 0.05,
					})
					.from(
						".ladder li",
						{
							x: (index: number) => (index % 2 ? 90 : -90),
							opacity: 0,
							duration: 0.5,
							ease: "back.out(1.6)",
							stagger: { each: 0.06, from: "end" },
						},
						0.15,
					)
					.fromTo(
						".summit",
						{ y: -120, opacity: 0 },
						{ y: 0, opacity: 1, duration: 0.4, ease: "power2.in" },
						0.85,
					)
					.fromTo(
						".summit",
						{ rotation: 12 },
						{
							rotation: -3,
							duration: 1.6,
							ease: "elastic.out(1.2, 0.25)",
							immediateRender: false,
						},
						1.25,
					);
			}),
		{ scope: root },
	);

	return (
		<section className="hero" id="ladder" ref={root}>
			<div className="hero-text">
				<h1 tabIndex={-1}>
					{HEADLINE.map((word) => (
						<Fragment key={word}>
							<span>{word}</span>{" "}
						</Fragment>
					))}
				</h1>
				<p>
					If you can call an API, you can start. Climb ten rungs, build ten projects, and finish
					with two you’d be proud to show in an interview.
				</p>
				<Link href={nextStage ? `/learn/${nextStage.id}` : "/learn"} className="button big">
					{account && completed.size ? "Keep climbing" : "Start climbing"}
				</Link>
				<a href="#plan" className="plain-link">
					See the whole plan
				</a>
			</div>
			<div className="ladder">
				<div
					className="climber"
					style={{ transform: `translateY(calc(var(--rung) * ${-height}))` }}
				>
					<Robot progress={built} cheer={height} />
				</div>
				<p className="summit">AI engineer</p>
				<ol reversed>
					{stages.toReversed().map((candidate) => {
						const number = stages.indexOf(candidate) + 1;
						return (
							<li key={candidate.id} className={`tone-${(number - 1) % 5}`}>
								<button
									type="button"
									className={number <= height ? "climbed" : undefined}
									aria-pressed={number === rung}
									onClick={() => pick(number)}
								>
									<span>{number}</span>
									{candidate.shortTitle}
								</button>
							</li>
						);
					})}
				</ol>
				<p className="ground">Zero: you can call an API</p>
			</div>
			<div className={`rung-detail tone-${(rung - 1) % 5}`} key={stage.id} aria-live="polite">
				<p>
					Project {rung}
					{stage.project.flagship && ", a flagship"}
				</p>
				<h2>{stage.project.title}</h2>
				<p>{stage.project.why}</p>
				<ol>
					{stage.project.tasks.map((task) => (
						<li key={task.id}>{task.title}</li>
					))}
				</ol>
				<Link href={`/learn/${stage.id}`}>Open the {stage.shortTitle} module</Link>
			</div>
		</section>
	);
}

function Plan() {
	const root = useRef<HTMLElement>(null);

	// A trail follows you down the plan, and each number lights up as the robot reaches it.
	useGSAP(
		() => {
			const phasesBox = root.current?.querySelector<HTMLElement>(".phases");
			const numbers = gsap.utils.toArray<HTMLElement>(".number");
			const first = numbers[0];
			const last = numbers.at(-1);
			if (!phasesBox || !first || !last) {
				return;
			}
			const measure = () => {
				const box = phasesBox.getBoundingClientRect();
				const top = first.getBoundingClientRect();
				const bottom = last.getBoundingClientRect();
				phasesBox.style.setProperty("--trail-x", `${top.left + top.width / 2 - box.left}px`);
				phasesBox.style.setProperty("--trail-top", `${top.top + top.height / 2 - box.top}px`);
				phasesBox.style.setProperty("--trail-length", `${bottom.top - top.top}px`);
			};
			measure();
			ScrollTrigger.create({
				trigger: first,
				endTrigger: last,
				start: "center 55%",
				end: "center 55%",
				onRefresh: measure,
				onUpdate: (self) => phasesBox.style.setProperty("--walked", String(self.progress)),
			});
			for (const number of numbers) {
				ScrollTrigger.create({
					trigger: number,
					start: "center 55%",
					end: "max",
					toggleClass: "reached",
				});
			}
			// Opening a project moves everything below it.
			const observer = new ResizeObserver(() => ScrollTrigger.refresh());
			observer.observe(phasesBox);
			return () => observer.disconnect();
		},
		{ scope: root },
	);

	return (
		<section id="plan" className="plan" ref={root}>
			<h2>The whole plan</h2>
			<p className="lead">
				Each project reuses the ones below it, so nothing you build is thrown away. Open one to see
				its tasks.
			</p>
			<div className="phases">
				<div className="trail" aria-hidden="true">
					<i />
					<img src="/favicon.svg" alt="" width="40" height="40" />
				</div>
				{phases.map((phase) => (
					<div className="phase" key={phase.id}>
						<div className="phase-title">
							<h3>{phase.title}</h3>
							<p>{phase.outcome}</p>
						</div>
						<div>
							{stages
								.filter((stage) => phase.stageIds.includes(stage.id))
								.map((stage) => {
									const number = stages.indexOf(stage) + 1;
									return (
										<details key={stage.id} className={`tone-${(number - 1) % 5}`}>
											<summary>
												<span className="number">{number}</span>
												<span>
													<strong>{stage.project.title}</strong>
													<span className="soft">
														{stage.title}
														{stage.project.flagship && ". Flagship project"}
													</span>
												</span>
											</summary>
											<div className="plan-body">
												<p>{stage.project.why}</p>
												<h4>Small projects along the way</h4>
												<ol>
													{stage.project.tasks.map((task) => (
														<li key={task.id}>
															<strong>{task.title}.</strong> {task.detail}
														</li>
													))}
												</ol>
												<h4>Reuses</h4>
												<p>{stage.project.buildsOn}</p>
												<Link href={`/learn/${stage.id}`}>Open the {stage.shortTitle} module</Link>
											</div>
										</details>
									);
								})}
						</div>
					</div>
				))}
			</div>
		</section>
	);
}

function Method() {
	const root = useRef<HTMLElement>(null);

	// Three cards in one deck, dealt out as you scroll.
	useGSAP(
		() => {
			gsap
				.matchMedia()
				.add("(prefers-reduced-motion: no-preference) and (min-width: 60rem)", () => {
					gsap.from("li", {
						xPercent: (index: number) => (1 - index) * 104,
						rotation: (index: number) => (index - 1) * 9 + 4,
						y: 70,
						ease: "none",
						scrollTrigger: {
							trigger: root.current,
							start: "top 75%",
							end: "top 25%",
							scrub: 0.6,
						},
					});
				});
		},
		{ scope: root },
	);

	return (
		<section className="method" ref={root} id="how">
			<h2>Every rung works the same way</h2>
			<ol>
				{steps.map(({ title, text, Icon }, index) => (
					<li key={title} className={`tone-${[0, 2, 1][index]}`}>
						<Icon size={44} strokeWidth={1.8} aria-hidden="true" />
						<h3>{title}</h3>
						<p>{text}</p>
					</li>
				))}
			</ol>
			<p>
				A project only counts when it runs from its README, has tests or scores, comes with a
				one-page design note, and you can explain every choice.
			</p>
		</section>
	);
}

export function Landing() {
	return (
		<>
			<LandingNav />
			<div className="landing">
				<main>
					<Ladder />
					<Plan />
					<Method />
					<section id="watch">
						<h2>Learn from people who do this work</h2>
						<p className="lead">
							Videos play right inside the lessons.{" "}
							<Link href="/learn/library">Browse them all</Link>
						</p>
						<div className="video-grid">
							{videos
								.filter((video) => featured.has(video.youtubeId))
								.map((video) => (
									<VideoPlayer key={video.youtubeId} video={video} />
								))}
						</div>
					</section>
					<section className="after">
						<h2>And after the top rung?</h2>
						<p>
							Pick what your next job needs: fine-tuning, voice and images, or running open models
							yourself. They’re left out on purpose, because you can get hired without them.
						</p>
						<Link href="/learn" className="button big">
							Open the course
						</Link>
					</section>
				</main>
			</div>
			<BackToTop />
			<SiteFooter />
		</>
	);
}
