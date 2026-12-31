import { useRef } from "react";
import { Link } from "wouter";
import { stages } from "../shared/roadmap.ts";
import { itemPath, useTracker } from "./tracker.ts";

/** Ten letters for ten modules. Each one fills with colour when its module is finished. */
function Wordmark() {
	const { progress } = useTracker();
	const letters = "AIENGINEER".split("");
	return (
		<svg className="wordmark" viewBox="0 0 1000 122" aria-hidden="true">
			<text x="500" y="116" textLength="976" textAnchor="middle">
				{letters.map((letter, index) => {
					const stage = stages[index];
					const finished = stage && progress.get(stage.id) === 1;
					return (
						<tspan
							key={stage?.id}
							className={`tone-${index % 5}${finished ? " finished" : ""}`}
							dx={index === 2 ? 34 : undefined}
						>
							{letter}
						</tspan>
					);
				})}
			</text>
		</svg>
	);
}

export function SiteFooter() {
	const { account, completed, deleteAccount, next } = useTracker();
	const deleteDialog = useRef<HTMLDialogElement>(null);
	return (
		<footer className="site-footer">
			<div className="footer-top">
				<div>
					<h2>Fall in love with AI engineering.</h2>
					<p>Ten projects, ten letters. One lights up below each time you finish a module.</p>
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
			<Wordmark />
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
