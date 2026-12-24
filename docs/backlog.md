# Backlog

## Accessibility

- Two visible windows of the same user in one browser both announce a new message.
- Not yet tested with a real screen reader (NVDA, JAWS, VoiceOver or TalkBack), with blind or low-vision users, or with accents and background noise.
- HearChat cannot be interrupted by voice while it talks, because it would hear itself.
- Phrases are matched by rules, so unusual wordings fail. Known ones: "play the previous message", "who sent me something", "show all conversations" and "message everyone hello" (there are no group messages; it should say so).
- While muted, the microphone could hear a screen reader's voice. Headphones avoid it.

## Placeholders

- The call, video call and contact info pages are unlinked and only simulate a result. Their history and media are hardcoded, and media items are not reachable by keyboard.
- Attachments and images are not supported.

## Technical

- No passwords; needed before hosting, together with HTTPS and the cookie's `Secure` flag.
- Browsers allow about six connections per site without HTTP/2, so a seventh open tab of one browser stalls.
- Voice does not work from a phone on the same Wi-Fi, because browsers need HTTPS for the microphone.
- The font loads from Google Fonts, and the icons of the call pages from a CDN, so they are missing offline.
- The demo is not deployed.
- `frontend/js/chat/people-drawer.js` is unused.
- The original template came from a friend, and its license is unknown. The call and contact pages still use its look; find out before publishing.

## Ideas from the original README

- More voice commands, such as calling a contact or checking their profile.
- Own speech models, to stop depending on browser support.
- Attachments: pictures, video, voice messages and documents.
