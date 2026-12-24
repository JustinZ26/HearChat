// Pure text parsing: no browser APIs, so all of it is covered by tests.

// Checked in order. Add new commands here and handle them in voice-control.js.
const COMMANDS = [
    ['reply', /\breply\b/],
    ['unread', /\bunread\b/],
    ['navigate', /\bnavigate\b/],
    ['message', /\bmessages?\b/],
    ['who', /\bwho\b/],
    ['test', /\btest(ing)?\b/],
];

const NUMBER_WORDS = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
};

/** Returns the command name in a spoken phrase, or null. */
export function parseCommand(transcript) {
    const text = transcript.toLowerCase();
    return COMMANDS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

/** Returns the first number in a phrase, as digits or as a word up to ten, or null. */
export function parseSpokenNumber(transcript) {
    const text = transcript.toLowerCase();
    const digits = text.match(/\d+/);
    if (digits) return Number(digits[0]);
    const word = text.match(/[a-z]+/g)?.find((w) => Object.hasOwn(NUMBER_WORDS, w));
    return word ? NUMBER_WORDS[word] : null;
}

export const isYes = (transcript) => /\byes\b/i.test(transcript);

/** Finds the contact named in a phrase; the longest matching name wins. */
export function findContactInSpeech(transcript, contacts) {
    const text = transcript.toLowerCase();
    return (
        contacts
            .filter((c) => text.includes(c.name.toLowerCase()))
            .sort((a, b) => b.name.length - a.name.length)[0] ?? null
    );
}

/** Builds the sentence announcing unread messages. */
export function describeUnread(contacts) {
    const lines = contacts
        .filter((c) => c.unread > 0)
        .map(
            (c) => `You have ${c.unread} unread message${c.unread > 1 ? 's' : ''} from ${c.name}.`,
        );
    return lines.length ? lines.join(' ') : "No unread messages. You're all caught up.";
}
