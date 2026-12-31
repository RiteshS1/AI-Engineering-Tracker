-- GitHub's numeric ID is the key because usernames can change.
CREATE TABLE users (
	id INTEGER PRIMARY KEY,
	login TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	last_login_at INTEGER NOT NULL
);

-- Only a hash of the session token is stored, so a leaked table can't be used to sign in.
CREATE TABLE sessions (
	token_hash TEXT PRIMARY KEY,
	user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	expires_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX sessions_user_id ON sessions (user_id);
CREATE INDEX sessions_expires_at ON sessions (expires_at);

CREATE TABLE progress (
	user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	item_id TEXT NOT NULL,
	completed_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, item_id)
) WITHOUT ROWID;

CREATE TABLE stage_notes (
	user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	stage_id TEXT NOT NULL,
	body TEXT NOT NULL,
	updated_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, stage_id)
) WITHOUT ROWID;
