import { normalizeName } from '../shared/username.js';

// Finding people by a spoken name. Pure functions, so all of it is covered by tests.

const MAX_WORDS = 5; // a username is at most this many spoken words
const GOOD_ENOUGH = 0.6;
const SAME_CONSONANTS = 0.85;
const TOO_CLOSE = 0.1;

const NUMBER_WORDS = 'one two three four five six seven eight nine ten'.split(' ');
const SOUNDS_LIKE = { won: 1, to: 2, too: 2, for: 4, ate: 8 };

/** Returns the number a whole phrase stands for ("3", "three", "number three"), or null. */
export function parseNumber(phrase) {
    const word = phrase
        .trim()
        .toLowerCase()
        .replace(/^number\s+/, '')
        .replace(/[.!?]+$/, '');
    if (/^\d+$/.test(word)) return Number(word);
    return NUMBER_WORDS.indexOf(word) + 1 || SOUNDS_LIKE[word] || null;
}

const letters = (text) => normalizeName(text).replace(/[^a-z0-9]/g, '');

/** What is left when vowels are misheard: "Keller" and "Kelra" are both "klr". */
const consonants = (text) =>
    letters(text)
        .replace(/[cq]/g, 'k')
        .replace(/[aeiouy]/g, '')
        .replace(/(.)\1+/g, '$1');

/** How many letters must be added, removed or replaced to turn `a` into `b`. */
function editDistance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= b.length; j += 1) {
            next[j] = Math.min(
                next[j - 1] + 1,
                row[j] + 1,
                row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
        row = next;
    }
    return row[b.length];
}

/** From 0 (nothing alike) to 1 (the same, apart from case, spaces and underscores). */
function similarity(spoken, name) {
    const [a, b] = [letters(spoken), letters(name)];
    if (!a || !b) return 0;
    const score = 1 - editDistance(a, b) / Math.max(a.length, b.length);
    const sameSound = consonants(a).length > 2 && consonants(a) === consonants(b);
    return score >= 0.4 && sameSound ? Math.max(score, SAME_CONSONANTS) : score;
}

/**
 * Finds the person named at the start of a phrase, allowing for mishearing.
 * Returns { found, rest }: everyone it could be, and the words after the name.
 */
export function matchName(phrase, people) {
    const words = phrase.trim().split(/\s+/).filter(Boolean);
    const matches = people
        .map((person) => {
            let best = { score: 0, size: 0 };
            for (let size = 1; size <= Math.min(MAX_WORDS, words.length); size += 1) {
                const score = similarity(words.slice(0, size).join(' '), person.username);
                if (score > best.score) best = { score, size };
            }
            return { person, ...best };
        })
        .filter(({ score }) => score >= GOOD_ENOUGH)
        // "jingko is real" also contains Jingko; the longer name is the one that was meant.
        .sort((a, b) => b.score - a.score || b.size - a.size);

    // Part of several names, such as "Jingko": everyone it could be.
    const first = letters(words[0] ?? '');
    const partial = people.filter(
        ({ username }) =>
            first.length > 3 && editDistance(first, letters(username).slice(0, first.length)) <= 1,
    );
    const [top] = matches;
    const isPartOfSeveral = top?.size === 1 && top.score < SAME_CONSONANTS && partial.length > 1;
    if (!top || isPartOfSeveral) return { found: partial, rest: words.slice(1).join(' ') };

    const found = matches.filter(({ score, size }) =>
        top.score === 1 ? score === 1 && size === top.size : score > top.score - TOO_CLOSE,
    );
    return { found: found.map(({ person }) => person), rest: words.slice(top.size).join(' ') };
}

/** Finds someone clearly named anywhere in a phrase, or returns null. */
export function findNamed(phrase, people) {
    const words = phrase.replace(/['’]s\b/g, '').split(/\s+/);
    const isNamed = ({ username }) =>
        words.some((word) => word.length > 2 && similarity(word, username) >= SAME_CONSONANTS);
    return people.find(isNamed) ?? null;
}
