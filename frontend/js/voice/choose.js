import { matchName, parseNumber } from './names.js';
import { isNo } from './understand.js';

export const CHOICES_PER_PAGE = 5; // more than this is hard to remember

/** Returns one spoken page of people; numbering starts at 1 on every page. */
export function getChoices(people, page) {
    const start = page * CHOICES_PER_PAGE;
    const choices = people.slice(start, start + CHOICES_PER_PAGE);
    const hasNext = start + CHOICES_PER_PAGE < people.length;
    const options = choices.map((p, i) => `${i + 1}, ${p.username}.`).join(' ');
    return {
        choices,
        hasNext,
        prompt: `${options} Say a number or a name${hasNext ? ', or “next” for more people' : ''}.`,
    };
}

const MAX_MISSES = 2;

/**
 * Asks which person is meant, unless only one is left. `everyone` is searched when a name
 * is said instead of a number. Resolves to a person, or null if the user gave up.
 */
export async function choosePerson(session, found, everyone, question) {
    if (found.length === 1) return found[0];
    let options = found.length ? found : everyone;
    let page = 0;
    let misses = 0;
    let intro = question;
    while (misses < MAX_MISSES) {
        const { choices, hasNext, prompt } = getChoices(options, page);
        const answer = await session.ask(`${intro} ${prompt}`, {
            hint: 'Say a number, a name, or “cancel”.',
        });
        if (typeof answer !== 'string' || isNo(answer)) return null;
        if (hasNext && /\b(?:next|more)\b/i.test(answer)) {
            page += 1;
            intro = '';
            continue;
        }
        const picked = choices[parseNumber(answer) - 1];
        if (picked) return picked;
        const named = matchName(answer, everyone).found;
        if (named.length === 1) return named[0];
        if (named.length) {
            options = named;
            page = 0;
        }
        intro = named.length ? 'Which one?' : 'I don’t know that name.';
        misses += 1;
    }
    return null;
}
