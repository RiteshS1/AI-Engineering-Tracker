import { useEffect, useState } from "react";
import { Link } from "wouter";
import { videos } from "../../shared/media.ts";
import { phases, stages } from "../../shared/roadmap.ts";
import { VideoPlayer } from "../Media.tsx";
import { Robot } from "../Robot.tsx";
import { SiteFooter } from "../SiteFooter.tsx";
import { ThemeButton } from "../ThemeButton.tsx";
import { stageOf, useTracker } from "../tracker.ts";

const featured = new Set(["LPZh9BOjkQs", "D7_ipDqhtwk", "GL0XhAj5LPE"]);

const steps = [
	{
		title: "Learn",
		text: "Short lessons with one idea each, the usual mistake, and something small to try.",
	},
	{
		title: "Build",
		text: "One project, split into small tasks. Each becomes its own public repo, with tests.",
	},
	{
		title: "Explain",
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
			height === 0 ? 500 : height === stages.length ? 1100 : 210,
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

	return (
		<section className="hero">
			<div className="hero-text">
				<h1 tabIndex={-1}>From zero to AI engineer, one project at a time</h1>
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
	return (
		<section id="plan" className="plan">
			<h2>The whole plan</h2>
			<p className="lead">
				Each project reuses the ones below it, so nothing you build is thrown away. Open one to see
				its tasks.
			</p>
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
		</section>
	);
}

export function Landing() {
	const { account } = useTracker();
	return (
		<>
			<div className="landing">
				<header className="landing-bar">
					<Link href="/" className="brand">
						<img src="/favicon.svg" alt="" width="30" height="30" />
						AI Engineering Tracker
					</Link>
					<nav aria-label="Main">
						<Link href="/learn/library" className="wide-only">
							Videos and reading
						</Link>
						{account ? (
							<Link href="/learn">Open my course</Link>
						) : (
							<a href="/auth/login">
								Sign in<span className="wide-only"> with GitHub</span>
							</a>
						)}
						<ThemeButton />
					</nav>
				</header>
				<main>
					<Ladder />
					<Plan />
					<section className="method">
						<h2>Every rung works the same way</h2>
						<ol>
							{steps.map((step) => (
								<li key={step.title}>
									<h3>{step.title}</h3>
									<p>{step.text}</p>
								</li>
							))}
						</ol>
						<p>
							A project only counts when it runs from its README, has tests or scores, comes with a
							one-page design note, and you can explain every choice.
						</p>
					</section>
					<section>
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
			<SiteFooter />
		</>
	);
}
