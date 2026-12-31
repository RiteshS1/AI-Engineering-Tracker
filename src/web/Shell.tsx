import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import type { Stage } from "../shared/roadmap.ts";
import { phases, stages } from "../shared/roadmap.ts";
import { Confetti } from "./Confetti.tsx";
import { Robot } from "./Robot.tsx";
import { SiteFooter } from "./SiteFooter.tsx";
import { ThemeButton } from "./ThemeButton.tsx";
import { useTracker } from "./tracker.ts";

function SidebarLink({ to, done, children }: { to: string; done?: boolean; children: ReactNode }) {
	const [path] = useLocation();
	return (
		<Link href={to} aria-current={path === to ? "page" : undefined}>
			<span>{children}</span>
			{done && (
				<svg viewBox="0 0 16 16" width="15" height="15" role="img" aria-label="done">
					<path d="m3 8.5 3.4 3.4L13 5" fill="none" stroke="currentColor" strokeWidth="2.4" />
				</svg>
			)}
		</Link>
	);
}

function SidebarModule({ stage, open }: { stage: Stage; open: boolean }) {
	const { completed, progress, viewingOwn } = useTracker();
	const [path] = useLocation();
	// Opening a module's page expands it. The arrow lets you look inside without leaving.
	const [expanded, setExpanded] = useState(open);
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		setExpanded(open);
	}
	const number = stages.indexOf(stage) + 1;
	const amount = progress.get(stage.id) ?? 0;
	const base = `/learn/${stage.id}`;
	return (
		<li className={`tone-${(number - 1) % 5}`}>
			<div className={open ? "module-row open" : "module-row"}>
				<Link href={base} aria-current={path === base ? "page" : undefined}>
					<svg className="ring" viewBox="0 0 36 36" aria-hidden="true">
						<circle cx="18" cy="18" r="15" />
						<circle cx="18" cy="18" r="15" pathLength="1" strokeDasharray={`${amount} 1`} />
						<text x="18" y="18.5">
							{number}
						</text>
					</svg>
					<span>{stage.shortTitle}</span>
					<span className="visually-hidden">, {Math.round(amount * 100)}% done</span>
				</Link>
				<button
					type="button"
					aria-expanded={expanded}
					aria-label={`Show pages in ${stage.shortTitle}`}
					onClick={() => setExpanded(!expanded)}
				>
					<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
						<path d="m5.5 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />
					</svg>
				</button>
			</div>
			{expanded && (
				<ul className="module-pages">
					{stage.topics.map((topic) => (
						<li key={topic.id}>
							<SidebarLink to={`/learn/${topic.id}`} done={completed.has(topic.id)}>
								{topic.title}
							</SidebarLink>
						</li>
					))}
					<li>
						<SidebarLink to={`${base}/project`} done={completed.has(stage.project.id)}>
							Project: {stage.project.title}
						</SidebarLink>
					</li>
					<li>
						<SidebarLink to={`${base}/questions`} done={completed.has(`${stage.id}/explained`)}>
							Interview questions
						</SidebarLink>
					</li>
					<li>
						<SidebarLink to={`${base}/resources`}>Videos, reading and tools</SidebarLink>
					</li>
					{viewingOwn && (
						<li>
							<SidebarLink to={`${base}/notes`}>My notes</SidebarLink>
						</li>
					)}
				</ul>
			)}
		</li>
	);
}

function Sidebar({ stage }: { stage: Stage | undefined }) {
	const { account, signOut } = useTracker();
	return (
		<>
			<Link href="/" className="brand">
				<img src="/favicon.svg" alt="" width="30" height="30" />
				AI Engineering Tracker
			</Link>
			<nav aria-label="Course">
				<ul className="module-pages top-pages">
					<li>
						<SidebarLink to="/learn">Overview</SidebarLink>
					</li>
					<li>
						<SidebarLink to="/learn/library">All videos and reading</SidebarLink>
					</li>
				</ul>
				{phases.map((phase) => (
					<section key={phase.id}>
						<h2>{phase.title}</h2>
						<ul>
							{stages
								.filter((candidate) => phase.stageIds.includes(candidate.id))
								.map((candidate) => (
									<SidebarModule key={candidate.id} stage={candidate} open={candidate === stage} />
								))}
						</ul>
					</section>
				))}
			</nav>
			<div className="sidebar-foot">
				{account ? (
					<>
						<span className="login">{account.login}</span>
						<button type="button" className="link" onClick={signOut}>
							Sign out
						</button>
					</>
				) : (
					<a className="button" href="/auth/login">
						Sign in with GitHub
					</a>
				)}
				<ThemeButton />
			</div>
		</>
	);
}

export function Companion({ stage }: { stage?: Stage | undefined }) {
	const { cheer, completed, progress, next } = useTracker();
	const [, navigate] = useLocation();
	const shown = stage ?? stages.find((candidate) => next?.id.startsWith(`${candidate.id}/`));
	const idle = !shown
		? "All ten parts. Let’s go and get hired."
		: progress.get(shown.id) === 1
			? shown.robot.done
			: shown.robot.need;
	return (
		<div className="companion">
			<p className="bubble" key={`${cheer.count}-${shown?.id}`} aria-live="polite">
				{cheer.line || idle}
			</p>
			<Robot
				progress={progress}
				currentId={shown?.id}
				cheer={cheer.count}
				onPick={(stageId) => navigate(`/learn/${stageId}`)}
			/>
			{cheer.finished && <Confetti key={cheer.count} />}
			<span className="visually-hidden">{completed.size} steps done</span>
		</div>
	);
}

export function Shell({ stage, children }: { stage?: Stage; children: ReactNode }) {
	const drawer = useRef<HTMLDialogElement>(null);
	const { clearCheer, account } = useTracker();
	const [path] = useLocation();
	const stageId = stage?.id;

	useEffect(() => drawer.current?.close(), [path]);
	useEffect(() => clearCheer(), [stageId, clearCheer]);

	return (
		<div className="shell">
			<a className="skip" href="#content">
				Skip to content
			</a>
			<aside className="sidebar">
				<Sidebar stage={stage} />
			</aside>
			<header className="mobile-bar">
				<button
					type="button"
					className="icon-button"
					aria-label="Open the menu"
					onClick={() => drawer.current?.showModal()}
				>
					<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
						<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" />
					</svg>
				</button>
				<Link href="/" className="brand">
					AI Engineering Tracker
				</Link>
				{account ? (
					<ThemeButton />
				) : (
					<a className="link" href="/auth/login">
						Sign in
					</a>
				)}
			</header>
			<dialog
				ref={drawer}
				className="drawer"
				aria-label="Menu"
				onClick={(event) => {
					// A click on the dialog itself is a click on the backdrop.
					if (event.target === event.currentTarget) {
						event.currentTarget.close();
					}
				}}
			>
				<div className="drawer-body">
					<button
						type="button"
						className="link drawer-close"
						onClick={() => drawer.current?.close()}
					>
						Close
					</button>
					<Sidebar stage={stage} />
				</div>
			</dialog>
			<div className="content" id="content">
				<main className={stage ? `tone-${stages.indexOf(stage) % 5}` : "tone-4"}>{children}</main>
				<SiteFooter />
			</div>
			{stage && (
				<aside className="side-robot" aria-label="Your robot">
					<Companion stage={stage} />
				</aside>
			)}
		</div>
	);
}
