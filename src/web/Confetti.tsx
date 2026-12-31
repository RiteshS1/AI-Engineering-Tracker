import type { CSSProperties } from "react";

type PieceStyle = CSSProperties & Record<`--${string}`, string>;

const pieces: Array<{ id: number; style: PieceStyle }> = Array.from({ length: 28 }, (_, index) => {
	const angle = (index / 28) * Math.PI * 2;
	const distance = 110 + ((index * 53) % 90);
	return {
		id: index,
		style: {
			"--x": `${Math.cos(angle) * distance}px`,
			"--y": `${Math.sin(angle) * distance - 60}px`,
			"--turn": `${(index * 97) % 540}deg`,
		},
	};
});

/** A single burst when a stage is finished. Hidden when someone prefers less motion. */
export function Confetti() {
	return (
		<div className="confetti" aria-hidden="true">
			{pieces.map((piece) => (
				<i key={piece.id} className={`tone-${piece.id % 5}`} style={piece.style} />
			))}
		</div>
	);
}
