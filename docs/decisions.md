# Decisions

Add new entries at the top. Do not reopen one without asking the user.

## 2026-12-24: Keyboard and screen reader access

- **The app's own voice announces replies, not a live region.** Using both would make screen reader users hear everything twice.
- **Alt+V starts a voice command.** Single keys clash with typing and screen reader navigation.

## 2026-12-24: Project foundation

- **Portfolio piece.** Favour polish and easy setup over production infrastructure.
- **Modular vanilla JavaScript, no build step.** Keeps the original stack and stays easy to read.
- **MySQL in Docker.** Everyone gets the same database from one command.
- **Static demo with mock data.** A public link needs no hosted database, and visitors do not share data.
- **One root `package.json`.** One install and one set of commands.
- **Lean agent docs.** `AGENTS.md` plus this folder; tool-specific files are pointers only.
- **ESLint, Prettier and Node's test runner.** Browser tests were left out to keep setup light.
