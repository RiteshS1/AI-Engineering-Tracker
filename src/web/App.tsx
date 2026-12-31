import { useEffect, useRef } from "react";
import { Redirect, Route, Switch, useLocation } from "wouter";
import type { Stage } from "../shared/roadmap.ts";
import { stages } from "../shared/roadmap.ts";
import { Landing } from "./pages/Landing.tsx";
import { LibraryPage } from "./pages/LibraryPage.tsx";
import { ModulePage } from "./pages/ModulePage.tsx";
import { Overview } from "./pages/Overview.tsx";
import { SearchProvider } from "./SearchMenu.tsx";
import { Shell } from "./Shell.tsx";
import { TrackerContext, useTrackerState } from "./tracker.ts";

/** Behaves like a normal page load: start at the top, and tell screen readers where they are. */
function usePageChange(path: string, status: string) {
	const lastPath = useRef(path);
	useEffect(() => {
		const title = document.querySelector<HTMLElement>("h1");
		document.title =
			path === "/" || !title
				? "AI Engineering Tracker"
				: `${title.innerText} | AI Engineering Tracker`;
		// Links like /#plan arrive before the page has rendered, so the browser can’t scroll itself.
		document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
		if (lastPath.current !== path) {
			lastPath.current = path;
			window.scrollTo(0, 0);
			title?.focus({ preventScroll: true });
		}
	}, [path, status]);
}

const PAGE_TITLES: Record<string, string> = {
	project: "Project",
	questions: "Interview questions",
	resources: "Videos and reading",
	notes: "My notes",
};

function pageTitle(stage: Stage, page = ""): string {
	const topic = stage.topics.find((candidate) => candidate.id === `${stage.id}/${page}`);
	return topic?.title ?? PAGE_TITLES[page] ?? "About this module";
}

export function App() {
	const tracker = useTrackerState();
	const [path] = useLocation();
	usePageChange(path, tracker.status);

	if (tracker.status !== "ready") {
		return (
			<main className="notice">
				{tracker.status === "loading" ? (
					<p role="status">Loading…</p>
				) : (
					<>
						<p role="alert">The tracker couldn’t load. Check your connection and try again.</p>
						<button type="button" className="button" onClick={tracker.retry}>
							Try again
						</button>
					</>
				)}
			</main>
		);
	}

	return (
		<TrackerContext value={tracker}>
			<SearchProvider>
				<Switch>
					<Route path="/">
						<Landing />
					</Route>
					{/* One route, so the sidebar keeps its scroll position between pages. */}
					<Route path="/learn/:stageId?/:page?">
						{({ stageId, page }) => {
							const stage = stages.find((candidate) => candidate.id === stageId);
							if (stage) {
								return (
									<Shell stage={stage} title={pageTitle(stage, page)}>
										<ModulePage key={path} stage={stage} page={page} />
									</Shell>
								);
							}
							if (stageId && (stageId !== "library" || page)) {
								return <Redirect to="/learn" />;
							}
							return (
								<Shell stage={undefined} title={stageId ? "Videos and reading" : "Overview"}>
									{stageId ? <LibraryPage /> : <Overview />}
								</Shell>
							);
						}}
					</Route>
					<Route>
						<Redirect to="/" />
					</Route>
				</Switch>
			</SearchProvider>
			<div className="message" role="status">
				{tracker.message && (
					<p>
						{tracker.message}
						<button type="button" className="link" onClick={tracker.clearMessage}>
							Dismiss
						</button>
					</p>
				)}
			</div>
		</TrackerContext>
	);
}
