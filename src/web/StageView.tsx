import type { ReactNode } from "react";
import { NOTE_MAX_LENGTH } from "../shared/roadmap.ts";
import type { Stage } from "../shared/roadmap.ts";

interface Props {
	stage: Stage;
	number: number;
	completed: ReadonlySet<string>;
	/** Missing when the visitor is looking at someone else's progress. */
	onToggle?: ((itemId: string, done: boolean) => void) | undefined;
	note?: { value: string; saved: string; saving: boolean } | undefined;
	onNoteChange: (value: string) => void;
	onNoteSave: () => void;
}

interface ItemProps extends Pick<Props, "completed" | "onToggle"> {
	id: string;
	title: string;
	children: ReactNode;
}

function Item({ id, title, completed, onToggle, children }: ItemProps) {
	const done = completed.has(id);
	const domId = `item-${id.replace("/", "-")}`;
	return (
		<div className="item">
			{onToggle ? (
				<input
					type="checkbox"
					id={domId}
					checked={done}
					aria-describedby={`${domId}-why`}
					onChange={(event) => onToggle(id, event.target.checked)}
				/>
			) : (
				<span className={done ? "mark done" : "mark"} aria-hidden="true" />
			)}
			<div>
				{onToggle ? (
					<label htmlFor={domId}>{title}</label>
				) : (
					<strong>
						{title}
						<span className="visually-hidden">{done ? " (done)" : " (not done yet)"}</span>
					</strong>
				)}
				<div id={`${domId}-why`} className="why">
					{children}
				</div>
			</div>
		</div>
	);
}

export function StageView(props: Props) {
	const { stage, number, completed, onToggle, note, onNoteChange, onNoteSave } = props;
	const shared = { completed, onToggle };
	return (
		<article id={stage.id} aria-labelledby="stage-title">
			<header className="stage-header">
				<h2 id="stage-title" tabIndex={-1}>
					{number}. {stage.title}
				</h2>
				<p>{stage.goal}</p>
			</header>

			<section>
				<h3>Learn</h3>
				{stage.topics.map((topic) => (
					<Item key={topic.id} id={topic.id} title={topic.title} {...shared}>
						{topic.why}
					</Item>
				))}
			</section>

			<section className="build">
				<h3>Build</h3>
				<Item id={stage.project.id} title={stage.project.title} {...shared}>
					<p>{stage.project.why}</p>
					<p>It’s done when:</p>
					<ul>
						{stage.project.doneWhen.map((condition) => (
							<li key={condition}>{condition}</li>
						))}
					</ul>
				</Item>
			</section>

			<section>
				<h3>Explain</h3>
				<Item id={`${stage.id}/explained`} title="I can answer these without notes" {...shared}>
					<ul>
						{stage.questions.map((question) => (
							<li key={question}>{question}</li>
						))}
					</ul>
				</Item>
			</section>

			<section>
				<h3>Other tools to know</h3>
				<dl className="tools">
					{stage.tools.map((tool) => (
						<div key={tool.name}>
							<dt>{tool.name}</dt>
							<dd>{tool.when}</dd>
						</div>
					))}
				</dl>
			</section>

			<section>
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
			</section>

			{note && (
				<section>
					<h3>
						<label htmlFor="note">Your notes</label>
					</h3>
					<p className="why" id="note-hint">
						Only you can see these.
					</p>
					<textarea
						id="note"
						rows={6}
						maxLength={NOTE_MAX_LENGTH}
						aria-describedby="note-hint"
						value={note.value}
						onChange={(event) => onNoteChange(event.target.value)}
					/>
					<button
						type="button"
						className="button"
						disabled={note.saving || note.value === note.saved}
						onClick={onNoteSave}
					>
						{note.saving ? "Saving…" : note.value === note.saved ? "Saved" : "Save notes"}
					</button>
				</section>
			)}
		</article>
	);
}
