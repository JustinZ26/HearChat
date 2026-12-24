# Backlog

## Accessibility

- Settings and media items are not reachable by keyboard.
- The app reads new replies aloud itself, so they are not in an `aria-live` region (it would speak them twice). Braille-only users get no announcement; an option to choose between the two would fix that.
- Not yet tested with a real screen reader (NVDA, JAWS, VoiceOver or TalkBack).
- Voice commands work only on the chat page.

## Placeholders

- Voice and video calls, attachments, images, settings, logout and contact actions only show an alert or simulate a result.
- The chat search box does nothing.
- The settings page shows a hardcoded user, and call history is hardcoded.

## Technical

- Message times are stored as text such as "5:57 PM", without a date.
- Contacts are looked up by name instead of id.
- The SQL in `chat-store.js` has no automated tests.
- Icons load from a CDN, so they are missing offline.
- The demo is not deployed.

## Ideas from the original README

- More voice commands, such as calling a contact or checking their profile.
- Own speech models, to stop depending on browser support.
- Attachments: pictures, video, voice messages and documents.
