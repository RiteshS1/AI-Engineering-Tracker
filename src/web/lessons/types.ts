export interface Lesson {
	/** Short paragraphs. `Backticks` mark inline code. */
	body: Array<string>;
	code?: { language: "python" | "sql" | "shell" | "docker" | "text"; text: string };
	/** The mistake people usually make here. */
	trap: string;
	/** Something small to try before the project. */
	task: string;
}

/** Keyed by topic ID. */
export type Lessons = Record<string, Lesson>;
