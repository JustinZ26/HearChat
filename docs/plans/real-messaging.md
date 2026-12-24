# Plan: real messaging

Status: **built**. Agreed answers from 2026-12-24 are marked "decided".

The screens described here were replaced the same day; see [voice-messenger.md](voice-messenger.md). Sign-in and settings are now part of `index.html`, sign-in works by voice, and messages can be taken back. The backend, data and "Adding passwords later" parts still apply.

## Goal

Two people sign in with a username, see everyone who has joined, and chat with each other live. It runs on one computer for now.

### Done when

1. Alex signs in from one browser and Sam from another, and each sees the other as online.
2. A message from Alex appears for Sam within a second, without a refresh.
3. Nobody can read or send messages as another user without signing in under that name.
4. Messages and unread counts survive a refresh and a server restart.
5. Everything above works by keyboard, and chatting works by voice.
6. `npm run demo` still works with no database.

### Not included

Passwords, a public room, group chats, real calls, attachments, message editing or deleting, and hosting.

## Decisions

| Topic         | Decision                                                                         |
| ------------- | -------------------------------------------------------------------------------- |
| Sign-in       | Username only (decided). A new name joins, an existing name signs in             |
| Who can chat  | Anyone can message anyone; chats are private between two users (decided)         |
| Layout        | People beside the chat; phones show the list first (decided)                     |
| Login voice   | Type the name; the app speaks errors and results (decided)                       |
| Fake buttons  | Hidden, except search, which gets built (decided)                                |
| Live delivery | Server-Sent Events: built into browsers, reconnects by itself, no new dependency |
| Read aloud    | Full text only for the open chat; otherwise "New message from Alex"              |
| Code split    | Same data interface for API and demo, so the UI never knows which one it uses    |

**There is no real security.** Anyone who types a username gets that account and its chats. Do not put this version online. See "Adding passwords later".

## What the user sees

### Login page (`login.html`)

- One field labelled "Username", focused on load, and a "Join" button. Enter submits.
- Rules: 2 to 20 letters, numbers or underscores. `Justin` and `justin` are the same user, shown as first typed.
- Errors appear under the field, are spoken, and return focus to the field.
- Someone already signed in skips this page.

### Chat page (`index.html`)

- Not signed in: go to the login page. Nothing is shown until that check finishes.
- Left: search and people. Most recent chats come first, then everyone else from A to Z. You are not in the list.
- Right: "Choose someone to chat with" until a person is picked. A refresh reopens the last chat.
- Nobody else yet: "No one else has joined yet."
- Lost connection: "Reconnecting..." is shown, and the app catches up by itself once it is back.

### Settings and hidden parts

- Settings keeps the username and a working "Log out". The fake rows go.
- Hidden: voice and video call, contact info, attach and image buttons. Their pages stay in the repo, unlinked.

## Database

Replaces `users`, `contacts` and the old `messages`.

```sql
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
```

- Unread counts and previews are calculated from `messages`, so they cannot drift.
- Times are stored in UTC and shown in the browser's time zone. This also fixes the "time without a date" backlog item.
- The seed turns Erlangga, JingkoisReal, Kelra and JingkoGod into sample users. They do not answer; sign in as one to test.

**Applying this needs `npm run db:reset`, which erases local data.** Look at what is in the database and ask before running it.

## API

Replaces the current four routes. All routes except signing in need a session and answer 401 without one.

| Route                               | Purpose                                                   |
| ----------------------------------- | --------------------------------------------------------- |
| `POST /api/session` `{ username }`  | Join or sign in; sets the cookie                          |
| `GET /api/session`                  | `{ username }` of the current user                        |
| `DELETE /api/session`               | Log out                                                   |
| `GET /api/people`                   | `[{ username, online, unread, lastMessage }]`             |
| `GET /api/messages?with=&before=`   | Up to 50 messages, oldest first; `before` is a message id |
| `POST /api/messages` `{ to, text }` | Send; returns the saved `{ id, from, to, text, sentAt }`  |
| `POST /api/read` `{ with, upTo }`   | Mark their messages as read, up to that message id        |
| `GET /api/events`                   | Live event stream                                         |

- The sender always comes from the session. The browser can no longer say who a message is from.
- The cookie is random, `HttpOnly`, `SameSite=Lax`, and lasts 30 days. Add `Secure` when hosting.
- Bad input gives 400, an unknown person 404. Messaging yourself gives 400.

### Live events

| Event      | Sent to                        | Data                   |
| ---------- | ------------------------------ | ---------------------- |
| `message`  | Sender and recipient, all tabs | The saved message      |
| `read`     | The reader's own tabs          | `{ with, upTo }`       |
| `presence` | Everyone                       | `{ username, online }` |

- The server keeps open connections in memory, so this supports one server process.
- `presence` for an unknown name also tells the page that someone new joined.
- A user goes offline five seconds after their last connection closes, so a refresh does not flicker.
- A comment is sent every 25 seconds to keep connections open.
- Events can be missed while disconnected. On every reconnect the page reloads people and the open chat; messages are matched by `id`, so none appear twice.
- If reconnecting fails, the page checks the session and goes to the login page if it has ended.

## Frontend data interface

Both `api-source.js` and `mock-source.js` implement:

```text
getSession()              -> { username } or null
login(username)           -> { username }
logout()
getPeople()               -> [{ username, online, unread, lastMessage }]
getMessages(username, { before })
sendMessage(to, text)     -> message
markRead(username, upTo)
subscribe({ onMessage, onRead, onPresence, onReconnect, onDisconnect }) -> unsubscribe
```

In the demo, `mock-source.js` accepts any username and produces the canned replies itself. `chat-controller.js` loses all knowledge of fake replies.

## Voice and accessibility

- Commands keep their names. "Reply", "who" and "message" say "Choose someone to chat with first" when no chat is open.
- "Navigate" compares names without case, spaces or underscores, so hearing "jing kois real" finds `JingkoisReal`.
- No match, or more than one: it offers five people at a time. Say a number, or "next".
- A new message is read in full only when its chat is open and the tab is visible. Otherwise only the sender's name is spoken.
- Your own messages are never announced.
- The people list becomes one tab stop with arrow keys, like the message list, because it can get long. Focus must stay on the same person when the order changes.
- Search filters as you type, and the number of results is available to screen readers.
- The microphone icon turns white on the red listening button.

## Steps

Each step ends with `npm run check` passing.

### 1. Login and database

- `database/schema.sql`, `database/seed.sql`: new tables and sample users.
- `backend/src/session.js`: create, look up and end sessions; middleware that sets the current user.
- `backend/src/session-routes.js`: the three session routes.
- `frontend/login.html`, `js/pages/login.js`, `styles/login.css`.
- `frontend/js/shared/username.js`: the username rules as a pure function. The backend keeps its own check, because browser checks can be skipped.
- **Check:** joining, signing back in, logging out, refreshing, and each invalid name.

### 2. People and saved messages

- `backend/src/chat-store.js` and `chat-routes.js`: people, messages and read state for the signed-in user.
- Rename `contacts` to `people` in the chat modules, and add the empty states and search.
- Remove the fake buttons and settings rows.
- `pages/contact-info.js` uses `getAllData()`, which goes away. Switch it to `getPeople()` so the unlinked page keeps working.
- **Check:** two users exchange messages with a refresh; a third user cannot see them.

### 3. Live delivery

- `backend/src/live-events.js`: connections, presence and heartbeat.
- `frontend/js/data/api-source.js`: `subscribe()` using `EventSource`.
- `chat-controller.js`: apply events, remove duplicates and catch up after reconnecting.
- **Check:** instant messages both ways, two tabs for one user, and a server restart in the middle of a chat.

### 4. Voice and accessibility

- `voice/commands.js`: name matching, "next" and paging. `voice/voice-control.js`: the changed flows.
- Announcement rules, keyboard support for the people list, and the microphone icon.
- **Check:** the whole flow without a mouse, and every voice command with simulated speech. The user then tries a real microphone.

### 5. Demo, tests and docs

- `mock-source.js` and `mock-data.js`: the new interface, with replies arriving through `subscribe()`.
- Update `AGENTS.md`, `README.md`, `docs/architecture.md`, `docs/voice-commands.md`, `docs/decisions.md` and `docs/backlog.md`.
- **Check:** the six "Done when" points, in the full app and the demo where they apply.

## Tests

- **Without a database (`npm run check`):** username rules, name matching, paging, API validation, 401s, the event stream, and the demo source.
- **With a database (`npm run test:db`, new):** the real SQL, run against a separate throwaway MySQL container on port 3308, so tests never touch your data. It covers unread counts, message order, privacy between users and names that differ only in case.
- **In the browser:** two users in separate sessions, on desktop and phone sizes.

## Risks

| Risk                                                       | Answer                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Two normal tabs share one login, which looks like a bug    | README explains using a private window for the second user                      |
| Browsers block speech until the user interacts with a page | Important states are also shown on screen, not only spoken                      |
| Voice does not work from a phone on the same Wi-Fi         | Browsers allow the microphone only on `localhost` or HTTPS; solved when hosting |
| Strangers' messages get read aloud                         | Only the open chat is read in full; Escape stops it                             |
| Names that sound alike                                     | The app offers a numbered list instead of guessing                              |

## Adding passwords later

Only signing in changes: add a `password_hash` column, check it in `POST /api/session`, and limit repeated attempts. Sessions, chats and live events stay as they are. Existing users would need a way to claim their name.
