CREATE TABLE facts (
id TEXT PRIMARY KEY, category TEXT NOT NULL, priority TEXT NOT NULL, team TEXT NOT NULL,
agent TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, first_response_at TEXT, resolved_at TEXT,
response_minutes REAL NOT NULL CHECK(response_minutes>=0), resolution_minutes REAL NOT NULL CHECK(resolution_minutes>=0),
response_budget INTEGER NOT NULL CHECK(response_budget>0), resolution_budget INTEGER NOT NULL CHECK(resolution_budget>0),
is_active INTEGER NOT NULL, is_response_assessable INTEGER NOT NULL, is_response_met INTEGER NOT NULL,
is_resolution_assessable INTEGER NOT NULL, is_resolution_met INTEGER NOT NULL, is_escalated INTEGER NOT NULL,
ever_resolved INTEGER NOT NULL, reopened INTEGER NOT NULL
);
