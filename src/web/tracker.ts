import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import type { Stage } from "../shared/roadmap.ts";
import { itemIds, stageItems, stages } from "../shared/roadmap.ts";
import type { Account } from "../shared/types.ts";
import { ApiError, client, describeError } from "./client.ts";

const LOGIN_MESSAGES: Record<string, string> = {
	failed: "GitHub sign-in didn’t finish. Try again.",
	cancelled: "Sign-in cancelled. You can keep browsing without an account.",
	unavailable: "Sign-in isn’t set up yet. You can still browse everything.",
	busy: "Too many sign-in attempts. Wait a minute, then try again.",
};

export const allItems = stages.flatMap(stageItems);

export function stageOf(itemId: string): Stage | undefined {
	return stages.find((stage) => itemId.startsWith(`${stage.id}/`));
}

/** The page where an item can be read and ticked. */
export function itemPath(itemId: string): string {
	const stage = stageOf(itemId);
	if (!stage || stage.topics.some((topic) => topic.id === itemId)) {
		return `/learn/${itemId}`;
	}
	return `/learn/${stage.id}/${itemId === `${stage.id}/explained` ? "questions" : "project"}`;
}

function takeLoginMessage(): string {
	const params = new URLSearchParams(window.location.search);
	return LOGIN_MESSAGES[params.get("login") ?? ""] ?? "";
}

/** Everything about whose progress is on screen, and how to change it. */
export function useTrackerState() {
	const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
	const [account, setAccount] = useState<Account | null>(null);
	const [ownerCompleted, setOwnerCompleted] = useState<Array<string>>([]);
	const [showOwner, setShowOwner] = useState(false);
	const [message, setMessage] = useState(takeLoginMessage);
	const [drafts, setDrafts] = useState<Record<string, string>>({});
	const [savingNote, setSavingNote] = useState<string | null>(null);
	const [cheer, setCheer] = useState({ count: 0, line: "", finished: false });
	const [attempt, setAttempt] = useState(0);
	// Saves run one at a time so quick clicks on the same item can't arrive out of order.
	const saveQueue = useRef<Promise<unknown>>(Promise.resolve());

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

	useEffect(() => {
		// Drop ?login=… so a reload doesn't repeat the message.
		if (window.location.search) {
			window.history.replaceState(null, "", window.location.pathname + window.location.hash);
		}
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
	const progress = useMemo(
		() =>
			new Map(
				stages.map((stage) => {
					const items = stageItems(stage);
					return [stage.id, items.filter((item) => completed.has(item.id)).length / items.length];
				}),
			),
		[completed],
	);

	const clearCheer = useCallback(
		() => setCheer((value) => ({ ...value, line: "", finished: false })),
		[],
	);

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
		const stage = stageOf(itemId);
		const finishes =
			done &&
			stage !== undefined &&
			stageItems(stage).every((item) => item.id === itemId || completed.has(item.id));
		const title = allItems.find((item) => item.id === itemId)?.title ?? "";
		setCheer({
			count: cheer.count + (done ? 1 : 0),
			line: finishes ? stage.robot.done : done ? `Done: ${title}. I can feel that one.` : "",
			finished: finishes,
		});
		setMessage(
			finishes ? `${stage.shortTitle} finished. Your robot’s new part: ${stage.robot.part}.` : "",
		);
		applyDone(itemId, done);
		saveQueue.current = saveQueue.current
			.then(() => client.setDone(itemId, done))
			.catch((error: unknown) => {
				applyDone(itemId, !done);
				clearCheer();
				handleError(error);
			});
	};

	const saveNote = async (stageId: string) => {
		const body = drafts[stageId];
		if (body === undefined) {
			return;
		}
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

	return {
		status,
		account,
		viewingOwn,
		completed,
		progress,
		next: allItems.find((item) => !completed.has(item.id)),
		cheer,
		message,
		clearMessage: () => setMessage(""),
		clearCheer,
		retry: () => {
			setStatus("loading");
			setAttempt(attempt + 1);
		},
		/** Missing when the visitor is looking at someone else's progress. */
		toggle: viewingOwn ? toggle : undefined,
		showOwner,
		setShowOwner,
		note: (stageId: string) => {
			const saved = account?.notes[stageId] ?? "";
			return { value: drafts[stageId] ?? saved, saved, saving: savingNote === stageId };
		},
		editNote: (stageId: string, body: string) => setDrafts({ ...drafts, [stageId]: body }),
		saveNote,
		signOut: () => void leave(client.logout, "You’re signed out."),
		deleteAccount: () => void leave(client.deleteAccount, "Your account and data are deleted."),
	};
}

export type Tracker = ReturnType<typeof useTrackerState>;

export const TrackerContext = createContext<Tracker | null>(null);

export function useTracker(): Tracker {
	const tracker = useContext(TrackerContext);
	if (!tracker) {
		throw new Error("useTracker needs a TrackerContext above it");
	}
	return tracker;
}
