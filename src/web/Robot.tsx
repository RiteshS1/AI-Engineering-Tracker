import type { ReactNode } from "react";
import { useEffect, useId, useRef } from "react";

interface Part {
	stageId: string;
	/** Area the part covers: x, y, width, height. It fills from the bottom up. */
	box: [number, number, number, number];
	shape: ReactNode;
}

const behind: Array<Part> = [
	{
		stageId: "production",
		box: [84, 222, 252, 178],
		shape: (
			<>
				<path className="c-flame flame" d="M100 352q14 48 28 0ZM292 352q14 48 28 0Z" />
				<rect className="c-coral" x="92" y="246" width="44" height="100" rx="20" />
				<rect className="c-coral" x="284" y="246" width="44" height="100" rx="20" />
				<path className="c-dark" d="M100 344h28l5 13H95ZM292 344h28l5 13h-38Z" />
			</>
		),
	},
	{
		stageId: "mcp",
		box: [250, 330, 150, 150],
		shape: (
			<>
				<path className="s-dark" d="M262 350c58 8 84 26 66 54s-24 48 14 46" />
				<rect className="c-yellow" x="340" y="432" width="34" height="36" rx="9" />
				<path className="s-metal" d="M376 442h14M376 458h14" />
			</>
		),
	},
	{
		stageId: "python",
		box: [136, 352, 148, 138],
		shape: (
			<>
				<path className="s-metal thick" d="M176 360v96M244 360v96" />
				<circle className="c-dark" cx="176" cy="410" r="12" />
				<circle className="c-dark" cx="244" cy="410" r="12" />
				<path
					className="c-sky"
					d="M142 484v-10a24 24 0 0 1 24-24h22a12 12 0 0 1 12 12v22ZM278 484v-10a24 24 0 0 0-24-24h-22a12 12 0 0 0-12 12v22Z"
				/>
			</>
		),
	},
	{
		stageId: "agents",
		box: [52, 176, 326, 184],
		shape: (
			<>
				<path className="s-metal thick arm-left" d="M146 276q-46 8-50 56" />
				<g className="arm-right">
					<path className="s-metal thick" d="M276 276q56-4 62-56" />
					<circle className="c-teal" cx="340" cy="206" r="21" />
					<path className="s-ink" d="M331 200v-10M340 197v-12M349 200v-10" />
				</g>
				<circle className="c-teal" cx="95" cy="338" r="19" />
			</>
		),
	},
	{
		stageId: "llm",
		box: [142, 32, 136, 78],
		shape: (
			<>
				<path className="c-glass" d="M150 104a60 62 0 0 1 120 0Z" />
				<path
					className="c-pink"
					d="M172 102c-10-14 0-28 12-26 2-14 20-18 27-8 8-10 25-5 26 8 13-2 20 14 11 26Z"
				/>
				<path className="s-ink thin" d="M210 72v28M190 88q8-6 12 4M232 84q-9-3-10 7" />
			</>
		),
	},
	{
		stageId: "search",
		box: [44, 44, 82, 116],
		shape: (
			<>
				<path className="s-metal" d="M118 150 88 98" />
				<circle className="c-yellow" cx="84" cy="90" r="13" />
				<path className="s-yellow waves" d="M66 104a24 24 0 0 1 2-31M54 112a40 40 0 0 1 4-50" />
			</>
		),
	},
];

const front: Array<Part> = [
	{
		stageId: "langgraph",
		box: [156, 264, 108, 44],
		shape: (
			<>
				<rect className="c-dark" x="160" y="268" width="100" height="36" rx="10" />
				<path className="s-metal thin" d="M178 286h22l14-8h28M200 286l14 8h28" />
				<circle className="c-yellow" cx="178" cy="286" r="6" />
				<circle className="c-coral" cx="242" cy="278" r="5" />
				<circle className="c-mint" cx="242" cy="294" r="5" />
			</>
		),
	},
	{
		stageId: "rag",
		box: [156, 312, 108, 46],
		shape: (
			<>
				<rect className="c-dark" x="160" y="314" width="100" height="42" rx="10" />
				<rect className="c-coral" x="170" y="322" width="13" height="28" rx="2" />
				<rect className="c-yellow" x="185" y="326" width="11" height="24" rx="2" />
				<rect className="c-sky" x="198" y="321" width="14" height="29" rx="2" />
				<rect className="c-mint" x="214" y="327" width="11" height="23" rx="2" />
				<path className="c-pink" d="m229 326 11-3 8 26-11 3Z" />
			</>
		),
	},
	{
		stageId: "interviews",
		box: [172, 226, 76, 38],
		shape: (
			<>
				<path className="c-coral" d="M210 245 178 230v30ZM210 245l32-15v30Z" />
				<circle className="c-yellow" cx="210" cy="245" r="7" />
			</>
		),
	},
	{
		stageId: "evals",
		box: [52, 298, 86, 102],
		shape: (
			<>
				<path
					className="c-mint"
					d="M95 304q18 13 37 13v29c0 25-16 40-37 49-21-9-37-24-37-49v-29q19 0 37-13Z"
				/>
				<path className="s-ink" d="m79 348 12 12 22-25" />
			</>
		),
	},
];

interface Props {
	/** How much of each stage is done, from 0 to 1. */
	progress: ReadonlyMap<string, number>;
	currentId?: string | undefined;
	/** Changes on every tick, which replays the happy hop. */
	cheer?: number;
	onPick?: (stageId: string) => void;
}

export function Robot({ progress, currentId, cheer = 0, onPick }: Props) {
	const clipId = useId();
	const svg = useRef<SVGSVGElement>(null);

	useEffect(() => {
		const follow = (event: PointerEvent) => {
			const box = svg.current?.getBoundingClientRect();
			if (!box) {
				return;
			}
			const dx = event.clientX - (box.left + box.width / 2);
			const dy = event.clientY - (box.top + box.height * 0.32);
			const distance = Math.hypot(dx, dy) || 1;
			const reach = Math.min(distance / 40, 8);
			svg.current?.style.setProperty("--look-x", `${(dx / distance) * reach}px`);
			svg.current?.style.setProperty("--look-y", `${(dy / distance) * reach}px`);
		};
		window.addEventListener("pointermove", follow, { passive: true });
		return () => window.removeEventListener("pointermove", follow);
	}, []);

	const finished = [...progress.values()].filter((value) => value === 1).length;

	const drawPart = ({ stageId, box: [x, y, width, height], shape }: Part) => {
		const amount = progress.get(stageId) ?? 0;
		const state = `${amount === 1 ? " complete" : ""}${stageId === currentId ? " current" : ""}`;
		return (
			<g key={stageId} className={`part part-${stageId}${state}`} onClick={() => onPick?.(stageId)}>
				<clipPath id={`${clipId}${stageId}`}>
					<rect
						className="fill-level"
						x={x}
						y={y}
						width={width}
						height={height}
						style={{ transform: `translateY(${(1 - amount) * height}px)` }}
					/>
				</clipPath>
				{amount < 1 && <g className="blueprint">{shape}</g>}
				<g clipPath={`url(#${clipId}${stageId})`}>{shape}</g>
			</g>
		);
	};

	return (
		<svg
			ref={svg}
			className={onPick ? "robot pickable" : "robot"}
			viewBox="30 20 372 484"
			role="img"
			aria-label={`Robot with ${finished} of ${progress.size} parts finished`}
		>
			<ellipse className="shadow" cx="210" cy="488" rx="104" ry="9" />
			<g key={cheer} className={cheer ? "body hop" : "body"}>
				{behind.map(drawPart)}
				<rect className="c-metal" x="192" y="216" width="36" height="34" />
				<rect className="c-teal" x="140" y="238" width="140" height="130" rx="34" />
				<rect className="c-metal" x="108" y="140" width="22" height="42" rx="9" />
				<rect className="c-metal" x="290" y="140" width="22" height="42" rx="9" />
				<rect className="c-teal" x="120" y="98" width="180" height="128" rx="46" />
				<rect className="c-face" x="138" y="118" width="144" height="88" rx="30" />
				<g className="eyes">
					<rect className="c-eye" x="169" y="140" width="17" height="27" rx="8.5" />
					<rect className="c-eye" x="234" y="140" width="17" height="27" rx="8.5" />
				</g>
				<path
					className="s-eye"
					d={finished > 0 || cheer ? "M196 179q14 13 28 0" : "M199 182q11 5 22 0"}
				/>
				{front.map(drawPart)}
			</g>
		</svg>
	);
}
