# HearChat

**HearChat** is a web-based messaging app designed with visually impaired users in mind. Voice commands and text-to-speech let people navigate and chat without relying on visuals.

## Features

- **Hands-free:** press any key once, then only talk. Say "read", "message Kelra I am on my way" or "help"; HearChat answers and keeps listening. See [all voice commands](docs/voice-commands.md).
- **Safe to use without looking:** messages are read back and sent only after a clear "yes", and "undo" reverses the latest action.
- **Forgiving:** names are found even when misheard, and unclear phrases get suggestions.
- **Keyboard access:** press Alt+V to talk. Tab reaches every control, and arrow keys move between people and messages.
- **Live chat:** join with a username, see who is online and message anyone. Messages arrive at once.
- **Spoken messages:** new messages in the open chat are read aloud; for other chats you hear who wrote.
- **Your way:** change voice speed, volume, text size and colours, or mute HearChat to use your own screen reader.

There are no passwords: anyone who types a username gets that account and its chats. **Do not put this version online.** In the demo, the other people are simulated and answer with canned replies.

## Tech stack

HTML, CSS and JavaScript modules, Node.js with Express, and MySQL.

## Run it

You need Node.js 22.9 or newer. Voice commands need a browser with speech recognition, such as Chrome.

### Demo, no database

```sh
npm install
npm run demo
```

### Full app

This also needs Docker.

```sh
npm install
cp .env.example .env
npm run db:up
npm run dev
```

Both run at <http://localhost:3000>. If that port is taken, set `PORT` in `.env`.

If the server says the database has an older layout, run `npm run db:reset`. It **erases local data**.

### Try it with two people

Tabs of one browser share a login, so use a normal window for the first person and a private window (or another browser) for the second. Join with a different name in each. The sample users, such as Kelra, do not answer; sign in as one to see their side.

## Develop

`npm run check` runs formatting, lint and tests. `npm run test:db` tests the SQL in a throwaway database and needs Docker. For the code layout see [AGENTS.md](AGENTS.md), and for the design see [docs/architecture.md](docs/architecture.md). Planned work is in the [backlog](docs/backlog.md).
