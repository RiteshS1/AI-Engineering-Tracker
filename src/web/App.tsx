import { useEffect, useMemo, useRef, useState } from "react";
import { itemIds, stageItems, stages } from "../shared/roadmap.ts";
import type { Account } from "../shared/types.ts";
import { ApiError, client, describeError } from "./client.ts";
import { Passage } from "./Passage.tsx";
import { StageView } from "./StageView.tsx";

const LOGIN_MESSAGES: Record<string, string> = {
	failed: "GitHub sign-in didn’t finish. Try again.",
	cancelled: "Sign-in cancelled. You can keep browsing without an account.",
	unavailable: "Sign-in isn’t set up yet. You can still browse the roadmap.",
	busy: "Too many sign-in attempts. Wait a minute, then try again.",
};

const allItems = stages.flatMap(stageItems);

function stageFromHash(): string | undefined {
	const id = window.location.hash.slice(1);
	return stages.some((stage) => stage.id === id) ? id : undefined;
}

function takeLoginMessage(): string {
	const params = new URLSearchParams(window.location.search);
	return LOGIN_MESSAGES[params.get("login") ?? ""] ?? "";
}

export function App() {
	const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
	const [account, setAccount] = useState<Account | null>(null);
	const [ownerCompleted, setOwnerCompleted] = useState<Array<string>>([]);
	const [showOwner, setShowOwner] = useState(false);
	const [message, setMessage] = useState(takeLoginMessage);
	const [hashStage, setHashStage] = useState(stageFromHash);
	const [drafts, setDrafts] = useState<Record<string, string>>({});
	const [savingNote, setSavingNote] = useState<string | null>(null);
	const deleteDialog = useRef<HTMLDialogElement>(null);
	// Saves run one at a time so quick clicks on the same item can't arrive out of order.
	const saveQueue = useRef<Promise<unknown>>(Promise.resolve());

	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let active = true;
		Promise.all([client.owner(), client.me()]).then(
			([owner, me]) => {
				if (active) {
					setOwnerCompleted(owner.completed);
					setAccount(me);
					setStatus("ready");
				}
			},
			() => {
				if (active) {
					setStatus("failed");
				}
			},
		);
		return () => {
			active = false;
		};
	}, [attempt]);

	const retry = () => {
		setStatus("loading");
		setAttempt(attempt + 1);
	};

	useEffect(() => {
		// Drop ?login=… so a reload doesn't repeat the message.
		if (window.location.search) {
			window.history.replaceState(null, "", window.location.pathname + window.location.hash);
		}
	}, []);

	useEffect(() => {
		const onHashChange = () => {
			setHashStage(stageFromHash());
			const title = document.getElementById("stage-title");
			title?.focus({ preventScroll: true });
			title?.scrollIntoView();
		};
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, []);

	const hasUnsavedNote = Object.entries(drafts).some(
		([stageId, draft]) => draft !== (account?.notes[stageId] ?? ""),
	);
	useEffect(() => {
		if (!hasUnsavedNote) {
			return;
		}
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [hasUnsavedNote]);

	const viewingOwn = account !== null && !showOwner;
	const source = viewingOwn ? account.completed : ownerCompleted;
	const completed = useMemo(() => new Set(source.filter((id) => itemIds.has(id))), [source]);
	const next = allItems.find((item) => !completed.has(item.id));
	const nextStage = next && stages.find((stage) => next.id.startsWith(`${stage.id}/`));
	const current = stages.find((stage) => stage.id === hashStage) ?? nextStage ?? stages[0];

	const handleError = (error: unknown) => {
		setMessage(describeError(error));
		if (error instanceof ApiError && error.code === "signed_out") {
			setAccount(null);
		}
	};

	const applyDone = (itemId: string, done: boolean) => {
		const change = (items: Array<string>) =>
			done ? [...new Set([...items, itemId])] : items.filter((id) => id !== itemId);
		setAccount((value) => value && { ...value, completed: change(value.completed) });
		if (account?.isOwner) {
			setOwnerCompleted(change);
		}
	};

	const toggle = (itemId: string, done: boolean) => {
		setMessage("");
		applyDone(itemId, done);
		saveQueue.current = saveQueue.current
			.then(() => client.setDone(itemId, done))
			.catch((error: unknown) => {
				applyDone(itemId, !done);
				handleError(error);
			});
	};

	const saveNote = async (stageId: string, body: string) => {
		setSavingNote(stageId);
		setMessage("");
		try {
			await client.saveNote(stageId, body);
			setAccount((value) => value && { ...value, notes: { ...value.notes, [stageId]: body } });
		} catch (error) {
			handleError(error);
		} finally {
			setSavingNote(null);
		}
	};

	const leave = async (action: () => Promise<Response>, doneMessage: string) => {
		try {
			await action();
			setAccount(null);
			setDrafts({});
			setShowOwner(false);
			setMessage(doneMessage);
			const owner = await client.owner();
			setOwnerCompleted(owner.completed);
		} catch (error) {
			handleError(error);
		}
	};

	if (status !== "ready") {
		return (
			<main className="notice">
				{status === "loading" ? (
					<p role="status">Loading the roadmap…</p>
				) : (
					<>
						<p role="alert">The tracker couldn’t load. Check your connection and try again.</p>
						<button type="button" className="button" onClick={retry}>
							Try again
						</button>
					</>
				)}
			</main>
		);
	}

	const savedNote = account?.notes[current.id] ?? "";
	return (
		<>
			<a className="skip" href={`#${current.id}`}>
				Skip to the current stage
			</a>
			<header className="top">
				<span className="site">AI Engineering Tracker</span>
				<nav aria-label="Account">
					{account ? (
						<>
							<span>{account.login}</span>
							<button
								type="button"
								className="link"
								onClick={() => void leave(client.logout, "You’re signed out.")}
							>
								Sign out
							</button>
						</>
					) : (
						<a className="button" href="/auth/login">
							Sign in with GitHub
						</a>
					)}
				</nav>
			</header>

			<main>
				<section className="intro">
					<h1>From API scripts to AI agents</h1>
					<p>
						{viewingOwn && !account.isOwner
							? `Your progress: ${completed.size} of ${allItems.length} pieces done.`
							: `Ritesh is learning AI engineering in public by building ten projects. ${completed.size} of ${allItems.length} pieces are done.`}{" "}
						{next && (
							<>
								Next:{" "}
								<a href={`#${nextStage?.id ?? current.id}`}>
									<strong>{next.title}</strong>
								</a>
							</>
						)}
					</p>
					{account && !account.isOwner && (
						<button type="button" className="link" onClick={() => setShowOwner(!showOwner)}>
							{showOwner ? "Show my progress" : "Show Ritesh’s progress"}
						</button>
					)}
					<Passage completed={completed} nextId={next?.id} />
				</section>

				<div className="workspace">
					<nav className="stages" aria-label="Stages">
						<ol>
							{stages.map((stage, index) => {
								const items = stageItems(stage);
								const done = items.filter((item) => completed.has(item.id)).length;
								return (
									<li key={stage.id}>
										<a
											href={`#${stage.id}`}
											aria-current={stage.id === current.id ? "true" : undefined}
										>
											<span>
												{index + 1}. {stage.title}
											</span>
											<span className="count">
												{done}/{items.length}
												<span className="visually-hidden"> done</span>
											</span>
										</a>
									</li>
								);
							})}
						</ol>
					</nav>
					<StageView
						stage={current}
						number={stages.indexOf(current) + 1}
						completed={completed}
						onToggle={viewingOwn ? toggle : undefined}
						note={
							viewingOwn
								? {
										value: drafts[current.id] ?? savedNote,
										saved: savedNote,
										saving: savingNote === current.id,
									}
								: undefined
						}
						onNoteChange={(value) => setDrafts({ ...drafts, [current.id]: value })}
						onNoteSave={() => void saveNote(current.id, drafts[current.id] ?? savedNote)}
					/>
				</div>
			</main>

			<footer>
				<h2>Your data</h2>
				<p>
					Signing in saves your GitHub ID, username, progress and notes in a Cloudflare database.
					Your progress and notes are private. Only Ritesh’s progress is shown publicly. There’s no
					tracking or advertising, and the cookies only cover the bot check and sign-in.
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
				<p>
					<a href="https://github.com/RiteshS1/AI-Engineering-Tracker">Source code on GitHub</a>
				</p>
			</footer>

			<dialog ref={deleteDialog} aria-labelledby="delete-title">
				<h2 id="delete-title">Delete your account?</h2>
				<p>
					This permanently deletes your progress and notes. Export them first if you want a copy.
				</p>
				<form method="dialog">
					<button type="submit" className="button">
						Keep my account
					</button>
					<button
						type="submit"
						className="button danger"
						onClick={() => void leave(client.deleteAccount, "Your account and data are deleted.")}
					>
						Delete my account
					</button>
				</form>
			</dialog>

			<div className="message" role="status">
				{message && (
					<p>
						{message}
						<button type="button" className="link" onClick={() => setMessage("")}>
							Dismiss
						</button>
					</p>
				)}
			</div>
		</>
	);
}
