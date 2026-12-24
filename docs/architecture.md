# Architecture

```text
page (HTML) -> js/pages/* -> chat-controller -> data/index.js -+-> api-source  -> Express -> MySQL
                                  ^    |                       +-> mock-source -> sessionStorage
                       voice-control   +-> chat-view (DOM)
```

## Frontend

- Each HTML page loads one module from `js/pages/`.
- `chat-controller.js` owns the contact list and open chat. Buttons and voice commands both go through it.
- The open contact's name is kept in `sessionStorage`, so the call and contact pages know who it is.
- Calls and replies are simulated (`shared/call-simulator.js`, `chat/simulated-replies.js`).
- `styles/main.css` imports `responsive.css` last so its rules win.

## Keyboard and focus

- Contacts are buttons. Opening one moves focus to the chat heading, so screen readers announce it.
- The message list is a single tab stop; arrow keys, Home and End move inside it (`shared/roving-focus.js`).
- `chat-view.js` updates contacts in place and only appends new messages. Redrawing them would lose keyboard focus.
- On phones, the open contact list makes the chat behind it `inert`; Escape closes the list.

## Data sources

`js/config.js` selects `api` or `mock`. `npm run build:demo` copies `frontend/` to `dist/` and switches the copy to `mock`. The result is plain static files that any static host can serve. Demo data lasts until the browser tab closes.

## API

| Method and path               | Input                      | Result                             |
| ----------------------------- | -------------------------- | ---------------------------------- |
| `GET /api/get-all-data`       | none                       | `{ user, contacts }`               |
| `GET /api/get-messages?name=` | contact name               | `[{ from, text, time }]`, in order |
| `POST /api/save-message`      | `{ to, from, text, time }` | `{ ok: true }`                     |
| `POST /api/mark-read`         | `{ name }`                 | `{ ok: true }`                     |

Errors return `{ error }` with 400 for bad input, 404 for an unknown contact and 500 otherwise. Saving a message from `them` raises the contact's unread count.

## Backend

`server.js` starts the process, `app.js` builds the Express app, `chat-routes.js` validates input and `chat-store.js` runs the SQL. Tests pass a fake store to `createApp`, so they need no database and do not cover the SQL.
