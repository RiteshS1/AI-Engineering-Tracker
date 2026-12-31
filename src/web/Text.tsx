import type { Lesson } from "./lessons/types.ts";

/** Turns `backticks` into inline code. */
export function Text({ children }: { children: string }) {
	return children
		.split("`")
		.map((part, index) => (index % 2 === 1 ? <code key={`${index}-${part}`}>{part}</code> : part));
}

const TOKENS =
	/(?<comment>#.*|--\s.*)|(?<string>"[^"\n]*"|'[^'\n]*')|\b(?<keyword>async|await|class|def|for|from|if|import|not|return|with|SELECT|FROM|WHERE|ORDER BY|LIMIT|CREATE INDEX|ON|USING|AS|DESC|None|True|False)\b/g;

function highlight(text: string) {
	const parts = [];
	let end = 0;
	for (const match of text.matchAll(TOKENS)) {
		const kind = Object.entries(match.groups ?? {}).find(([, value]) => value)?.[0];
		parts.push(
			text.slice(end, match.index),
			<span key={match.index} className={`code-${kind}`}>
				{match[0]}
			</span>,
		);
		end = match.index + match[0].length;
	}
	return [...parts, text.slice(end)];
}

export function CodeBlock({ language, text }: NonNullable<Lesson["code"]>) {
	return (
		// Wide code scrolls sideways, so it has to be reachable by keyboard.
		<pre className="code" tabIndex={0} aria-label="Code example">
			<code>{language === "text" ? text : highlight(text)}</code>
		</pre>
	);
}
