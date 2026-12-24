# HearChat

**HearChat** is a web-based messaging app designed with visually impaired users in mind. Voice commands and text-to-speech let people navigate and chat without relying on visuals.

## Features

- **Hold to speak:** hold anywhere on the chat page for one second, then say a command such as "reply", "unread", "who", "navigate" or "message". See [all voice commands](docs/voice-commands.md).
- **Keyboard access:** press Alt+V for a voice command and Escape to stop it. Tab reaches every chat control, and arrow keys move between messages.
- **Spoken messages:** click a message bubble, or press Enter on it, to hear it. New replies are read aloud.
- **Dictation:** use the microphone button to fill in a message by voice.

Contacts are simulated: they answer with canned replies, and calls are mock-ups.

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

## Develop

`npm run check` runs formatting, lint and tests. For the code layout see [AGENTS.md](AGENTS.md), and for the design see [docs/architecture.md](docs/architecture.md). Planned work is in the [backlog](docs/backlog.md).
