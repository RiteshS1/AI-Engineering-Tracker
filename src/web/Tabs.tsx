import type { KeyboardEvent, ReactNode } from "react";
import { useRef } from "react";

export interface Tab {
	id: string;
	label: string;
	/** Shows a tick next to the label. */
	done?: boolean;
	content: ReactNode;
}

interface Props {
	tabs: Array<Tab>;
	activeId: string;
	onChange: (id: string) => void;
}

const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

export function Tabs({ tabs, activeId, onChange }: Props) {
	const list = useRef<HTMLDivElement>(null);
	const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];
	if (!active) {
		return null;
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const step = steps[event.key];
		if (!step) {
			return;
		}
		event.preventDefault();
		const index = (tabs.indexOf(active) + step + tabs.length) % tabs.length;
		const next = tabs[index];
		if (next) {
			onChange(next.id);
			list.current?.querySelector<HTMLElement>(`#tab-${next.id}`)?.focus();
		}
	};

	return (
		<>
			<div className="tabs" role="tablist" ref={list} onKeyDown={onKeyDown}>
				{tabs.map((tab) => (
					<button
						key={tab.id}
						type="button"
						role="tab"
						id={`tab-${tab.id}`}
						aria-selected={tab === active}
						aria-controls="tab-panel"
						tabIndex={tab === active ? 0 : -1}
						onClick={() => onChange(tab.id)}
					>
						{tab.label}
						{tab.done && (
							<svg viewBox="0 0 16 16" width="14" height="14" role="img" aria-label="done">
								<path d="m3 8.5 3.4 3.4L13 5" fill="none" stroke="currentColor" strokeWidth="2.4" />
							</svg>
						)}
					</button>
				))}
			</div>
			<div
				className="tab-panel"
				role="tabpanel"
				id="tab-panel"
				aria-labelledby={`tab-${active.id}`}
			>
				{active.content}
			</div>
		</>
	);
}
