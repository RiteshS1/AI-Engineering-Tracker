import { useEffect, useRef } from "react";
import { Redirect, Route, Switch, useLocation } from "wouter";
import { stages } from "../shared/roadmap.ts";
import { Landing } from "./pages/Landing.tsx";
import { LibraryPage } from "./pages/LibraryPage.tsx";
import { ModulePage } from "./pages/ModulePage.tsx";
import { Overview } from "./pages/Overview.tsx";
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
			<Switch>
				<Route path="/">
					<Landing />
				</Route>
				<Route path="/learn">
					<Shell>
						<Overview />
					</Shell>
				</Route>
				<Route path="/learn/library">
					<Shell>
						<LibraryPage />
					</Shell>
				</Route>
				<Route path="/learn/:stageId/:page?">
					{({ stageId, page }) => {
						const stage = stages.find((candidate) => candidate.id === stageId);
						return stage ? (
							<Shell stage={stage}>
								<ModulePage key={path} stage={stage} page={page} />
							</Shell>
						) : (
							<Redirect to="/learn" />
						);
					}}
				</Route>
				<Route>
					<Redirect to="/" />
				</Route>
			</Switch>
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
