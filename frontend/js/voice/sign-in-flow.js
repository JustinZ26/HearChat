import { checkUsername } from '../shared/username.js';
import { isYes } from './understand.js';

/** Turns "my name is Sam Lee" into "SamLee". */
export function nameFromSpeech(phrase) {
    return phrase
        .replace(/^(?:my name is|i am|i'm|i’m|it's|it’s|call me)\s+/i, '')
        .replace(/[^A-Za-z0-9_ ]/g, '')
        .split(' ')
        .filter(Boolean)
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join('');
}

/** Asks for a name until the user confirms one. Shows it with `showName`. */
export async function askForName(session, { showName, note = '' }) {
    let question = `${note}What name do you want to use?`;
    for (;;) {
        const heard = await session.ask(question, { hint: 'Say your name.' });
        if (typeof heard !== 'string') {
            await session.listen({ waiting: true });
            question = 'What name do you want to use?';
            continue;
        }
        const { username, error } = checkUsername(nameFromSpeech(heard));
        if (error) {
            question = `${error} What name do you want to use?`;
            continue;
        }
        showName(username);
        // Spelled out, because names that sound the same are different accounts.
        const answer = await session.ask(
            `I heard ${username}, spelled ${[...username].join(', ')}. Is that right?`,
            { hint: 'Say “yes” or “no”.' },
        );
        if (typeof answer === 'string' && isYes(answer)) return username;
        question = 'Okay. Say the name again, or spell it letter by letter.';
    }
}
