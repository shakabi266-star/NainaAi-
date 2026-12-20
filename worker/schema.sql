-- Cloudflare D1 schema for Naina AI Video dataset.
-- Run this in the D1 console after creating the database.

CREATE TABLE IF NOT EXISTS dataset_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  prompt TEXT NOT NULL,
  video_url TEXT NOT NULL,
  permission INTEGER NOT NULL DEFAULT 0 CHECK (permission IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dataset_items_status
ON dataset_items(status);

CREATE INDEX IF NOT EXISTS idx_dataset_items_created_at
ON dataset_items(created_at);
