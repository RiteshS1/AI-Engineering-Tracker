import type { ReactNode } from "react";
import { useTracker } from "./tracker.ts";

export function Check() {
	return (
		<span className="check" aria-hidden="true">
			<svg viewBox="0 0 24 24">
				<path d="m5.5 12.5 4.3 4.3L18.5 7.5" pathLength="1" />
			</svg>
		</span>
	);
}

interface Props {
	id: string;
	title: string;
	children?: ReactNode;
}

/** A row that can be ticked, or a read-only one when it's someone else's progress. */
export function Item({ id, title, children }: Props) {
	const { completed, toggle } = useTracker();
	const done = completed.has(id);
	const domId = `item-${id.replace("/", "-")}`;
	if (!toggle) {
		return (
			<div className={done ? "item done" : "item"}>
				<Check />
				<span>
					<strong>{title}</strong>
					<span className="visually-hidden">{done ? " (done)" : " (not done yet)"}</span>
					{children && <span className="soft">{children}</span>}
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
				onChange={(event) => toggle(id, event.target.checked)}
			/>
			<Check />
			<span>
				<strong id={`${domId}-title`}>{title}</strong>
				{children && (
					<span className="soft" id={`${domId}-why`}>
						{children}
					</span>
				)}
			</span>
		</label>
	);
}
