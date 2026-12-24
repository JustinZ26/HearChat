import { LIMITS, valueText } from '../shared/preferences.js';
import { parseNumber } from './names.js';

const UNMUTED = 'I’m speaking out loud again.';
const MUTED = 'Muted. Your screen reader reads what I show. Say “unmute” to hear my voice again.';

/** Intents that change a preference. `setUndo` stores how to reverse the latest change. */
export function createSettingsFlows({ preferences, setUndo }) {
    const describe = {
        speed: (values) => `Speed ${valueText.speed(values)}.`,
        volume: (values) => `Volume ${valueText.volume(values)}.`,
        size: (values) => `${valueText.size(values)} text.`,
        theme: ({ theme }) => (theme === 'dark' ? 'Dark colours.' : 'Light colours.'),
        spoken: ({ spoken }) => (spoken ? UNMUTED : MUTED),
    };

    async function change(session, key, value, note = '') {
        const before = preferences.get()[key];
        preferences.set(key, value);
        setUndo((later) => change(later, key, before, 'Changed back. '));
        await session.say(note + describe[key](preferences.get()));
    }

    const step = (key, amount) => async (session) => {
        const [min, max] = LIMITS[key];
        const before = preferences.get()[key];
        const next = Math.min(max, Math.max(min, before + amount));
        if (next !== before) await change(session, key, next);
        else {
            const end = amount > 0 ? 'highest' : 'lowest';
            await session.say(`${describe[key](preferences.get())} That is the ${end} setting.`);
        }
    };

    return {
        summary: () => `${describe.speed(preferences.get())} ${describe.volume(preferences.get())}`,
        flows: {
            faster: step('speed', 1),
            slower: step('speed', -1),
            louder: step('volume', 1),
            quieter: step('volume', -1),
            biggerText: step('size', 1),
            smallerText: step('size', -1),
            darkMode: (session) => change(session, 'theme', 'dark'),
            lightMode: (session) => change(session, 'theme', 'light'),
            mute: (session) => change(session, 'spoken', false),
            unmute: (session) => change(session, 'spoken', true),
            async speed(session, { level }) {
                const [min, max] = LIMITS.speed;
                const number = parseNumber(level);
                if (number >= min && number <= max) await change(session, 'speed', number);
                else await session.say(`Say a speed from ${min} to ${max}.`);
            },
        },
    };
}
