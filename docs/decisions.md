# Decisions

Add new entries at the top. Do not reopen one without asking the user.

## 2026-12-24: Messenger design, run by voice

- **Everything works by voice, hands-free.** The purpose is messaging without seeing the screen. Mouse and keyboard run the same flows.
- **Looks like a familiar messenger.** Chat list, bubbles, message box. One blue brand colour on neutral greys; blue means "you" and "your turn". A transcript-style design was rejected because it looked like a forum.
- **One page.** Page changes would stop the voice until the next key press.
- **Only a plain "yes" sends.** "Ok wait" and "yes but change it" must never send a message.
- **Taking back deletes the message** instead of marking it, so its text is not kept. "Undo" sends it again as a new message.
- **Rules instead of a language model** for understanding phrases. No cost, no account, works in the demo. Unclear phrases get guesses.
- **Muting hands speech to the screen reader.** Replaces the earlier choice of having no live region.

## 2026-12-24: Real messaging

- **Username only, no passwords.** Anyone can use any name, so this version must not be hosted. `docs/plans/real-messaging.md` explains how to add passwords.
- **Anyone can message anyone, in private chats between two people.**
- **Server-Sent Events for live delivery.** Built into browsers and reconnects by itself, with no new dependency.
- **The server is the only source of unread counts and order.** Pages ask again after each change, so nothing can drift.
- **Only the open, visible chat is read out in full.** Other chats announce just the sender, so strangers' messages are not read aloud.
- **News waits for voice commands to finish.** Otherwise it would be recorded as part of the user's reply.
- **Features that did nothing were hidden.** Their pages stay in the repo, unlinked.

## 2026-12-24: Keyboard and screen reader access

- **Alt+V starts a voice command.** Single keys clash with typing and screen reader navigation.

## 2026-12-24: Project foundation

- **Portfolio piece.** Favour polish and easy setup over production infrastructure.
- **Modular vanilla JavaScript, no build step.** Keeps the original stack and stays easy to read.
- **MySQL in Docker.** Everyone gets the same database from one command.
- **Static demo with mock data.** A public link needs no hosted database, and visitors do not share data.
- **One root `package.json`.** One install and one set of commands.
- **Lean agent docs.** `AGENTS.md` plus this folder; tool-specific files are pointers only.
- **ESLint, Prettier and Node's test runner.** Browser tests were left out to keep setup light.
