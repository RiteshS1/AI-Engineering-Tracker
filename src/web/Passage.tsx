import { stageItems, stages } from "../shared/roadmap.ts";

const HUES = 5;

const position = new Map(stages.flatMap(stageItems).map((item, index) => [item.id, index]));

interface Props {
	completed: ReadonlySet<string>;
	nextId: string | undefined;
}

/** The whole syllabus as one passage, coloured in chunks the way a tokenizer view shows text. */
export function Passage({ completed, nextId }: Props) {
	return (
		<div className="passage">
			{stages.map((stage) => (
				<p key={stage.id}>
					<span className="passage-stage">{stage.title}</span>{" "}
					{stageItems(stage).map((item) => {
						const done = completed.has(item.id);
						const hue = (position.get(item.id) ?? 0) % HUES;
						const state = done ? " done" : item.id === nextId ? " next" : "";
						return (
							<span key={item.id}>
								<a className={`token hue-${hue}${state}`} href={`#${stage.id}`}>
									{item.title}
									{done && <span className="visually-hidden"> (done)</span>}
									{item.id === nextId && <span className="visually-hidden"> (next)</span>}
								</a>{" "}
							</span>
						);
					})}
				</p>
			))}
		</div>
	);
}
