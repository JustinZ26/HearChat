-- Runs automatically the first time the database container starts.
-- After editing, run `npm run db:reset` to apply it (this erases local data).
SET NAMES utf8mb4;

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    avatar VARCHAR(255) NOT NULL,
    status VARCHAR(10) NOT NULL
);

CREATE TABLE contacts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE, -- the API looks contacts up by name
    avatar VARCHAR(255) NOT NULL,
    status VARCHAR(10) NOT NULL,
    last_message VARCHAR(255) NOT NULL DEFAULT '',
    time VARCHAR(10) NOT NULL DEFAULT '',
    unread INT NOT NULL DEFAULT 0
);

CREATE TABLE messages (
    id INT PRIMARY KEY AUTO_INCREMENT, -- also gives the conversation order
    contact_id INT NOT NULL,
    sender ENUM('me', 'them') NOT NULL,
    text TEXT NOT NULL,
    time VARCHAR(10) NOT NULL,
    FOREIGN KEY (contact_id) REFERENCES contacts (id)
);
