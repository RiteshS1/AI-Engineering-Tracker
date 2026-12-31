export interface PublicProgress {
	completed: Array<string>;
}

export interface Account extends PublicProgress {
	login: string;
	isOwner: boolean;
	notes: Record<string, string>;
}
