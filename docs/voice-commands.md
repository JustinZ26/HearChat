# Voice commands

Everything in HearChat can be done by voice. Press any key or tap once to start; browsers allow no sound or microphone before that. HearChat then talks, plays a rising tone and listens, again and again.

- **It waits after silence.** Say "hey chat" to continue. Until then it ignores what it hears.
- **Interrupt it** with **Alt+V** (Option+V on macOS), the microphone button, or by holding the screen for a second. **Escape** also stops it talking.
- **"Stop listening"** turns the microphone off. New messages are still announced.

Recognition uses the browser's English model, so it needs Chrome or Edge. While the microphone is open, including while waiting for "hey chat", the browser may send audio to its maker.

| Say                                            | What happens                                                    |
| ---------------------------------------------- | --------------------------------------------------------------- |
| **what's new**                                 | Says who has written                                            |
| **read**                                       | Reads new messages, in this chat or from the next person        |
| **read Kelra**, **what did Kelra say**         | Opens that chat and reads what is new                           |
| **read the last three**, **older**             | Reads the latest messages, or the ones before                   |
| **open Kelra**, or just the name               | Opens a chat; asks if the name is unclear                       |
| **reply**, **reply I am on my way**            | Writes to the person you are chatting with                      |
| **message Kelra I am on my way**               | Writes to anyone; asks for what is missing                      |
| **take it back**                               | Deletes your last message, for both people                      |
| **undo**                                       | Reverses the latest action: sending, discarding, a setting      |
| **who**, **who's online**, **is Kelra online** | Says where you are, or who is there                             |
| **go back**                                    | Closes settings or the chat, and lists your chats               |
| **settings**                                   | Opens the settings; these also work from anywhere               |
| **faster**, **slower**, **speed 8**            | Changes the voice speed                                         |
| **louder**, **quieter**                        | Changes the voice volume                                        |
| **mute**, **unmute**                           | Hands everything to a screen reader or braille display, or back |
| **bigger text**, **smaller text**              | Changes the text size                                           |
| **dark mode**, **light mode**                  | Changes the colours                                             |
| **help**, **repeat**                           | Says what fits now (again for more), or the last thing said     |
| **log out**                                    | Asks first, then asks for a name                                |

Other wordings work too, such as "can you text Kelra" or "make the text bigger". If nothing matches, HearChat offers up to three guesses.

## Sending

A message is read back and sent only after a plain "yes" or "send it". "No" drops it, "change" records it again and "add" continues it. Any other answer asks again. After silence or an interruption it stays as a draft; say "reply" to finish it.

## Names

Names match without case, spaces or underscores, and when they are misheard: "Keller" finds Kelra. If several fit, HearChat offers five at a time: say a number, a name or "next".

## Add a command

1. Add its patterns to `RULES` in `frontend/js/voice/understand.js`, and hints for unclear phrases to `HINTS`. The first match wins.
2. Add a flow with the same name to `flows` in `frontend/js/voice/voice-control.js`. It receives `(session, intent)`. Say the result and any failure with `session.say()`.
3. If it changes something, call `setUndo()` with a flow that reverses it.
4. Cover the wording in `tests/understand.test.js` and update the table above.
