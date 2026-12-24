-- Runs automatically the first time the database container starts.
-- After editing, run `npm run db:reset` to apply it (this erases local data).
SET NAMES utf8mb4;

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(20) COLLATE utf8mb4_0900_ai_ci NOT NULL UNIQUE, -- ignores case
    created_at DATETIME(3) NOT NULL
);

CREATE TABLE sessions (
    token_hash CHAR(64) PRIMARY KEY, -- SHA-256; the raw token is only in the cookie
    user_id INT NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Unread counts and previews are calculated from this table, so they cannot drift.
CREATE TABLE messages (
    id BIGINT PRIMARY KEY AUTO_INCREMENT, -- also gives the order
    sender_id INT NOT NULL,
    recipient_id INT NOT NULL,
    text VARCHAR(2000) NOT NULL,
    sent_at DATETIME(3) NOT NULL, -- UTC
    read_at DATETIME(3) NULL,
    FOREIGN KEY (sender_id) REFERENCES users (id),
    FOREIGN KEY (recipient_id) REFERENCES users (id),
    INDEX conversation (sender_id, recipient_id, id),
    INDEX unread (recipient_id, read_at, sender_id)
);
