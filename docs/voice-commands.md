# Voice commands

On the chat page, start a command in one of these ways, wait for the tone, then speak:

- hold anywhere for one second
- press **Alt+V** (Option+V on macOS)
- use the "Voice command" button at the top of the chat

Press **Escape** to stop listening or speaking. Starting a new command also stops the current one.

Recognition uses the browser's built-in English model; browsers without it announce that voice commands are not supported.

| Say          | What happens                                                          |
| ------------ | --------------------------------------------------------------------- |
| **reply**    | Records a message, reads it back and sends it after "yes"             |
| **unread**   | Announces unread messages per contact                                 |
| **who**      | Says who you are chatting with                                        |
| **navigate** | Asks for a contact name; if there is no match, offers a numbered list |
| **message**  | Asks how many messages to read, from 1 to 10                          |
| **test**     | Says a random test phrase                                             |

Commands match whole words. If a phrase contains several, the first match in the `COMMANDS` list wins.

## Add a command

1. Add its name and pattern to `COMMANDS` in `frontend/js/voice/commands.js`.
2. Add a handler with the same name in `frontend/js/voice/voice-control.js`. It receives `{ say, listen }`. Announce the result and any failure with `say()`; both functions end the flow if the user cancels it.
3. Put text parsing in `commands.js` and cover it in `tests/voice-commands.test.js`.
4. Update the table above.
