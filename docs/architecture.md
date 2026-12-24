# Architecture

```text
buttons, keys -+
               +-> voice-control -> chat-controller -> data/index.js -+-> api-source  -> Express -> MySQL
speech --------+                          |                           +-> mock-source -> sessionStorage
                                          +-> chat-view (DOM)

Other people's messages come back the same way: Express -> Server-Sent Events -> api-source -> chat-controller
```

## Frontend

- `index.html` is the whole app: start cover, sign-in, chat list, chat and settings. Changing pages would end the hands-free conversation, because browsers need a new key press for sound.
- `chat-controller.js` owns the people list and the open chat. Buttons, voice and live events all go through it. It never speaks; it returns results, and `voice-control.js` says them.
- The server calculates order, previews and unread counts. After any change the controller asks for the people again instead of keeping its own count.
- Messages are matched by `id`, so one that arrives twice (as an answer and as an event) is shown and announced once.
- A message counts as read when it has been read out, or when the user moves to the messages or the text box. An interrupted reading leaves the rest unread.
- The open person's name is kept in `sessionStorage`, so a refresh reopens the chat.
- The call, video call and contact info pages are simulated and not linked from anywhere.
- `styles/main.css` imports `responsive.css` last so its rules win.

## Keyboard and focus

- People are buttons. Opening one moves focus to the chat heading.
- The people list and the message list are each a single tab stop; arrow keys, Home and End move inside them (`shared/roving-focus.js`).
- `syncList()` in `shared/dom.js` updates both lists in place. When the order changes it moves the other items around the focused one, because moving that one would lose the focus.
- On phones, only the list or the chat is shown (`data-view`), so nothing hidden can take focus.

## Voice

| File                                                | Job                                                                         |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| `conversation.js`                                   | The loop: speak, listen, act, repeat. Owns the microphone and interruptions |
| `understand.js`                                     | Phrase to intent, guesses, and what counts as yes (pure)                    |
| `names.js`                                          | Finds people by a spoken name, even a misheard one (pure)                   |
| `voice-control.js`                                  | One flow per intent; buttons run the same flows                             |
| `settings-flows.js`, `sign-in-flow.js`, `choose.js` | Smaller flows                                                               |

Each run gets a session. Interrupting starts a new run, and the old one ends with `Cancelled` at its next step, so two flows never talk at once.

News waits while something is being said or answered. It interrupts only a microphone that waits for "hey chat". When the page is hidden, listening pauses, because two pages cannot share the microphone.

When muted, `speech.js` writes to an `aria-live` region instead of speaking, so a screen reader never competes with HearChat's voice.

Preferences are kept in `localStorage` (`shared/preferences.js`).

## Data sources

`js/config.js` selects `api` or `mock`; `js/data/index.js` documents the interface both implement. `npm run build:demo` copies `frontend/` to `dist/` and switches the copy to `mock`. The result is plain static files that any static host can serve. Demo data lasts until the browser tab closes or another name signs in.

## API

All routes except signing in answer 401 without a session.

| Route                               | Purpose                                                   |
| ----------------------------------- | --------------------------------------------------------- |
| `POST /api/session` `{ username }`  | Join or sign in; sets the cookie                          |
| `GET /api/session`                  | `{ username }` of the current user                        |
| `DELETE /api/session`               | Log out                                                   |
| `GET /api/people`                   | `[{ username, online, unread, lastMessage }]`             |
| `GET /api/messages?with=&before=`   | Up to 50 messages, oldest first; `before` is a message id |
| `POST /api/messages` `{ to, text }` | Send; returns the saved `{ id, from, to, text, sentAt }`  |
| `DELETE /api/messages/:id`          | Take back your own message, for both people               |
| `POST /api/read` `{ with, upTo }`   | Mark their messages as read, up to that message id        |
| `GET /api/events`                   | Live event stream (Server-Sent Events)                    |

Errors return `{ error }` with 400 for bad input, 404 for an unknown person and 500 otherwise.

| Event      | Sent to                        | Data                   |
| ---------- | ------------------------------ | ---------------------- |
| `message`  | Sender and recipient, all tabs | The saved message      |
| `removed`  | Sender and recipient, all tabs | `{ id }`               |
| `read`     | The reader's own tabs          | `{ with, upTo }`       |
| `presence` | Everyone                       | `{ username, online }` |

Events can be missed while disconnected, so the page reloads people and the open chat on every connection. When a connection drops, it also checks that the session is still the same user.

## Backend

- `server.js` starts the process and `app.js` builds the Express app.
- `session.js` handles the cookie. It holds a random token; the database only has its SHA-256 hash.
- `session-routes.js` and `chat-routes.js` validate input, and `chat-store.js` runs the SQL.
- `live-events.js` keeps open connections in memory, so the app supports one server process. A user goes offline five seconds after their last connection closes.
- Times are stored in UTC and shown in the browser's time zone.

`npm run check` tests the API with an in-memory store. `npm run test:db` runs the real SQL in a throwaway container on port 3308.
