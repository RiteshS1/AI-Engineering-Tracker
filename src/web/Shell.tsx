import type { ReactNode } from "react";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { AppSidebar } from "@/components/AppSidebar.tsx";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar.tsx";
import { TooltipProvider } from "@/components/ui/tooltip.tsx";
import type { Stage } from "../shared/roadmap.ts";
import { stages } from "../shared/roadmap.ts";
import { BackToTop } from "./BackToTop.tsx";
import { Confetti } from "./Confetti.tsx";
import { Robot } from "./Robot.tsx";
import { SearchButton, SearchProvider } from "./SearchMenu.tsx";
import { SiteFooter } from "./SiteFooter.tsx";
import { ThemeButton } from "./ThemeButton.tsx";
import { useTracker } from "./tracker.ts";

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

/** The course layout. `title` names the current page in the top bar. */
export function Shell({
	stage,
	title,
	children,
}: {
	stage: Stage | undefined;
	title: string;
	children: ReactNode;
}) {
	const { clearCheer, account } = useTracker();
	const stageId = stage?.id;
	useEffect(() => clearCheer(), [stageId, clearCheer]);

	return (
		<SearchProvider>
			<TooltipProvider>
				<SidebarProvider
					// The sidebar saves this cookie itself, so it stays how you left it.
					defaultOpen={!document.cookie.includes("sidebar_state=false")}
				>
					<a className="skip" href="#content">
						Skip to content
					</a>
					<AppSidebar stage={stage} />
					<div className="inset">
						<header className="top-bar">
							<SidebarTrigger />
							<nav aria-label="Breadcrumb">
								<ol>
									{stage && (
										<li>
											<Link href={`/learn/${stage.id}`}>
												{stages.indexOf(stage) + 1}. {stage.shortTitle}
											</Link>
										</li>
									)}
									<li aria-current="page">{title}</li>
								</ol>
							</nav>
							<SearchButton />
							{!account && (
								<a className="top-sign-in" href="/auth/login">
									Sign in
								</a>
							)}
							<ThemeButton />
							<div className="rungs-read" aria-hidden="true" />
						</header>
						<div className="page">
							<div className="content" id="content">
								<main className={stage ? `tone-${stages.indexOf(stage) % 5}` : "tone-4"}>
									{children}
								</main>
							</div>
							{stage && (
								<aside className="side-robot" aria-label="Your robot">
									<Companion stage={stage} />
								</aside>
							)}
						</div>
						<BackToTop />
						<SiteFooter />
					</div>
				</SidebarProvider>
			</TooltipProvider>
		</SearchProvider>
	);
}
