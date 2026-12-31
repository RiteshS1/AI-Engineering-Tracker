import type { ReactNode } from "react";
import { useState } from "react";
import type { Stage } from "../shared/roadmap.ts";
import { NOTE_MAX_LENGTH } from "../shared/roadmap.ts";
import type { Tab } from "./Tabs.tsx";
import { Tabs } from "./Tabs.tsx";

interface Props {
	stage: Stage;
	number: number;
	total: number;
	completed: ReadonlySet<string>;
	/** Missing when the visitor is looking at someone else's progress. */
	onToggle?: ((itemId: string, done: boolean) => void) | undefined;
	note?: { value: string; saved: string; saving: boolean } | undefined;
	onNoteChange: (value: string) => void;
	onNoteSave: () => void;
	previous?: Stage | undefined;
	next?: Stage | undefined;
}

interface ItemProps extends Pick<Props, "completed" | "onToggle"> {
	id: string;
	title: string;
	children?: ReactNode;
}

function Item({ id, title, completed, onToggle, children }: ItemProps) {
	const done = completed.has(id);
	const domId = `item-${id.replace("/", "-")}`;
	const check = (
		<span className="check" aria-hidden="true">
			<svg viewBox="0 0 24 24">
				<path d="m5.5 12.5 4.3 4.3L18.5 7.5" pathLength="1" />
			</svg>
		</span>
	);
	if (!onToggle) {
		return (
			<div className={done ? "item done" : "item"}>
				{check}
				<span>
					<strong>{title}</strong>
					<span className="visually-hidden">{done ? " (done)" : " (not done yet)"}</span>
					{children && <span className="why">{children}</span>}
				</span>
			</div>
		);
	}
	return (
		<label className={done ? "item done tickable" : "item tickable"}>
			<input
				type="checkbox"
				checked={done}
				aria-labelledby={`${domId}-title`}
				aria-describedby={children ? `${domId}-why` : undefined}
				onChange={(event) => onToggle(id, event.target.checked)}
			/>
			{check}
			<span>
				<strong id={`${domId}-title`}>{title}</strong>
				{children && (
					<span className="why" id={`${domId}-why`}>
						{children}
					</span>
				)}
			</span>
		</label>
	);
}

function QuestionCards({ questions }: { questions: Array<string> }) {
	const [index, setIndex] = useState(0);
	return (
		<div className="question">
			<p className="question-count">
				Question {index + 1} of {questions.length}
			</p>
			<p className="question-text" key={index} aria-live="polite">
				{questions[index]}
			</p>
			<button
				type="button"
				className="button quiet"
				onClick={() => setIndex((index + 1) % questions.length)}
			>
				Next question
			</button>
		</div>
	);
}

function ToolPicker({ tools }: { tools: Stage["tools"] }) {
	const [selected, setSelected] = useState(tools[0]);
	return (
		<>
			<p className="lead">Tap a tool to see when you’d pick it.</p>
			<div className="chips">
				{tools.map((tool) => (
					<button
						key={tool.name}
						type="button"
						aria-pressed={tool === selected}
						onClick={() => setSelected(tool)}
					>
						{tool.name}
					</button>
				))}
			</div>
			<p className="answer" key={selected?.name} aria-live="polite">
				<strong>Pick {selected?.name} when:</strong> {selected?.when}
			</p>
		</>
	);
}

export function StageView(props: Props) {
	const { stage, number, total, completed, onToggle, note, onNoteChange, onNoteSave } = props;
	const [tabId, setTabId] = useState("learn");
	const shared = { completed, onToggle };
	const explainedId = `${stage.id}/explained`;

	const tabs: Array<Tab> = [
		{
			id: "learn",
			label: "Learn",
			done: stage.topics.every((topic) => completed.has(topic.id)),
			content: stage.topics.map((topic) => (
				<Item key={topic.id} id={topic.id} title={topic.title} {...shared}>
					{topic.why}
				</Item>
			)),
		},
		{
			id: "build",
			label: "Build",
			done: completed.has(stage.project.id),
			content: (
				<>
					<h3>{stage.project.title}</h3>
					<p className="lead">{stage.project.why}</p>
					<h4>It’s finished when</h4>
					<ul className="done-when">
						{stage.project.doneWhen.map((condition) => (
							<li key={condition}>{condition}</li>
						))}
					</ul>
					<Item id={stage.project.id} title="All of that is true" {...shared} />
				</>
			),
		},
		{
			id: "explain",
			label: "Explain",
			done: completed.has(explainedId),
			content: (
				<>
					<p className="lead">Answer out loud, as if you’re in an interview.</p>
					<QuestionCards questions={stage.questions} />
					<Item id={explainedId} title="I can answer these without notes" {...shared} />
				</>
			),
		},
		{
			id: "tools",
			label: "Tools",
			content: (
				<>
					<ToolPicker tools={stage.tools} />
					<h3>Read when you’re stuck</h3>
					<ul className="links">
						{stage.links.map((link) => (
							<li key={link.url}>
								<a href={link.url} target="_blank" rel="noreferrer">
									{link.label}
								</a>
							</li>
						))}
					</ul>
				</>
			),
		},
	];

	if (note) {
		const unchanged = note.value === note.saved;
		tabs.push({
			id: "notes",
			label: "Notes",
			content: (
				<>
					<label className="lead" htmlFor="note">
						Notes for this stage. Only you can see them.
					</label>
					<textarea
						id="note"
						rows={8}
						maxLength={NOTE_MAX_LENGTH}
						value={note.value}
						onChange={(event) => onNoteChange(event.target.value)}
					/>
					<button
						type="button"
						className="button"
						disabled={note.saving || unchanged}
						onClick={onNoteSave}
					>
						{note.saving ? "Saving…" : unchanged ? "Saved" : "Save notes"}
					</button>
				</>
			),
		});
	}

	return (
		<article className="panel" aria-labelledby="stage-title">
			<header>
				<p className="stage-number">
					Stage {number} of {total}
				</p>
				<h2 id="stage-title" tabIndex={-1}>
					{stage.title}
				</h2>
				<p>{stage.goal}</p>
			</header>
			<Tabs tabs={tabs} activeId={tabId} onChange={setTabId} />
			<nav className="stage-nav" aria-label="Previous and next stage">
				{props.previous && (
					<a href={`#${props.previous.id}`}>Back to {props.previous.shortTitle}</a>
				)}
				{props.next && (
					<a className="forward" href={`#${props.next.id}`}>
						On to {props.next.shortTitle}
					</a>
				)}
			</nav>
		</article>
	);
}
