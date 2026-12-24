# Plan: messenger design, run by voice

Status: **built, not finished**. State on 2026-12-24: every automated check passes, but nobody has used it with a real microphone yet. Start with "Next steps".

## Goal

In the user's words: a simple messaging app that can be navigated without any vision, so all control can be done using voice, with the experience of apps like WhatsApp or Discord. It should look professional and handmade, not like a template or an AI-generated page.

## Next steps

1. **Try it with a real microphone** in Chrome or Edge, with eyes closed: sign in, read, message someone, take it back, change a setting, log out. Expect problems with accents, noise and pauses.
2. Try it with a screen reader, using "mute", and with headphones.
3. Ask at least five blind or low-vision people to do the tasks in "What only people can prove".
4. Review the code; it has had no separate review.
5. Decide about the leftovers below.

Known gaps are in `docs/backlog.md`, and the reasons for each choice in `docs/decisions.md`.

## Leftovers

- `frontend/js/chat/people-drawer.js` is no longer used by anything.
- `docs/mockups/redesign.html` is the first, rejected mockup. `docs/mockups/messenger.html` is the approved one, with blue, green and plum to compare; the user chose blue. The app has moved on from it, so change the app and not the mockup.
- `login.html`, `settings.html` and their scripts were replaced by `index.html`. `docs/plans/real-messaging.md` still describes them.

## How the design got here

| Version | Look                                                               | What the user said                                         |
| ------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| 1       | Transcript in rows, large black-on-yellow bar, inspired by signage | Looks bad, like a forum; voice must control everything     |
| 2       | Messenger with bubbles; teal, mint and rust                        | Better, but the colours look bad and the settings feel off |
| 3       | Neutral greys and one blue; settings as a list with current values | Chose blue and asked to build it                           |

What stayed throughout: the typeface Atkinson Hyperlegible Next, made for low-vision readers; text contrast of at least 7:1; targets of at least 44px.

To avoid: purple gradients, glass effects, rows of identical cards, emoji as icons, slogans.

## Checked against the 8 golden rules

Shneiderman's rules. "Before" is what version 2 did when it was tested against them.

| Rule                  | Before                                         | Now                                                     |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| 1 Consistency         | "Message" sometimes read and sometimes sent    | Always sends; buttons run the same flows as phrases     |
| 2 Universal usability | Could talk over a screen reader                | "Mute" hands over to it; keyboard, touch and mouse work |
| 3 Feedback            | Passed                                         | Every phrase gets an answer, also when it fails         |
| 4 Closure             | Passed                                         | "Sent to Kelra", "That's all"                           |
| 5 Prevent errors      | 6 of 9 unsure answers, such as "ok wait", sent | Only a plain yes sends                                  |
| 6 Easy reversal       | "Undo" after a setting took back a message     | Reverses the latest action, whatever it was             |
| 7 User in control     | Closing settings closed the chat               | Returns to the chat; news never talks into an answer    |
| 8 Memory load         | Up to 9 options in one sentence                | At most 5; settings show their current value            |

Problems found earlier, worth testing again after changes: a "yes" after an interrupted question said "Okay" without sending; a new message turned the microphone on after "stop listening"; the panel said "Listening" while the microphone was blocked; a recording was lost when opening settings; extra key presses must not send.

## What only people can prove

The five human factors, with thresholds we proposed ourselves:

| Factor               | Known so far                                                                                                                      | Test with people                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Time to learn        | 36 of 40 wordings work or lead to a correct guess, but the rules were tuned on them. For 20 unseen wordings the mockup managed 13 | 8 of 10 send and read a message unaided in 5 minutes |
| Speed of performance | Messaging someone takes 2 phrases; the old app took 5 and 2 key presses                                                           | Time for "reply to the latest message"               |
| Rate of errors       | No unsure answer sent a message in tests                                                                                          | Fewer than 1 error in 10 tasks                       |
| Retention over time  | Unknown                                                                                                                           | The same tasks a week later, at most 20% slower      |
| Satisfaction         | Unknown                                                                                                                           | System Usability Scale of 68 or more                 |

## How it was tested

- `npm run check` and `npm run test:db`.
- `tests/browser/voice-check.js`: the whole demo by voice, without a microphone. Its first lines explain how to run it.
- By hand on 2026-12-24, with the full app on a throwaway database: two people chatting live, taking messages back on both sides, and stopping the server during a reply. The message stayed a draft and was sent after the server returned.
- By script on 2026-12-24: contrast, target sizes, overflow and scrolling at 1360, 390 and 320 pixels wide (320 stands for 400% zoom), in both themes, with normal and the largest text.

Not tested: real speech, screen readers, Windows high contrast, reduced motion, Firefox and Safari.
