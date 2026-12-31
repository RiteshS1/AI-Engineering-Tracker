import { useRef } from "react";
import { useTracker } from "./tracker.ts";

export function SiteFooter() {
	const { account, deleteAccount } = useTracker();
	const deleteDialog = useRef<HTMLDialogElement>(null);
	return (
		<footer className="site-footer">
			<h2>Your data</h2>
			<p>
				Signing in saves your GitHub ID, username, progress and notes in a Cloudflare database. Your
				progress and notes are private. Only Ritesh’s progress is public. There’s no tracking or
				advertising. Videos play from YouTube, which receives your IP address when you press play.
			</p>
			<p className="actions">
				<a href="https://github.com/RiteshS1/AI-Engineering-Tracker">Source code on GitHub</a>
				{account && (
					<>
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
					</>
				)}
			</p>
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
