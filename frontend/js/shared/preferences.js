// How this person wants HearChat to sound and look. Kept in this browser.
const KEY = 'hearchat-preferences';

export const LIMITS = { speed: [1, 10], volume: [1, 4], size: [0, 2] };
// Level 5 is normal speech. Practised listeners use speeds far above it.
const RATES = [0.6, 0.7, 0.8, 0.9, 1, 1.25, 1.5, 1.9, 2.4, 3];
const SIZES = ['Normal', 'Large', 'Largest'];

export const speechRate = ({ speed }) => RATES[speed - 1];
export const speechVolume = ({ volume }) => volume / LIMITS.volume[1];

/** The current value in words, the same on screen and when spoken. */
export const valueText = {
    speed: ({ speed }) => `${speed} of ${LIMITS.speed[1]}`,
    volume: (preferences) => `${speechVolume(preferences) * 100}%`,
    size: ({ size }) => SIZES[size],
};

export const defaults = { speed: 5, volume: 4, size: 0, spoken: true, theme: 'light' };

/** Drops anything that is not a valid preference, such as values from an older version. */
export function readPreferences(json, fallback = defaults) {
    let saved;
    try {
        saved = JSON.parse(json) ?? {};
    } catch {
        saved = {};
    }
    const result = { ...fallback };
    for (const [key, [min, max]] of Object.entries(LIMITS)) {
        if (Number.isInteger(saved[key]) && saved[key] >= min && saved[key] <= max) {
            result[key] = saved[key];
        }
    }
    if (typeof saved.spoken === 'boolean') result.spoken = saved.spoken;
    if (['light', 'dark'].includes(saved.theme)) result.theme = saved.theme;
    return result;
}

/** Loads the preferences; `onChange` runs now and after every change. */
export function createPreferences(onChange) {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const fallback = { ...defaults, theme: prefersDark ? 'dark' : 'light' };
    let current = fallback;
    try {
        current = readPreferences(localStorage.getItem(KEY), fallback);
    } catch {
        // Storage can be blocked; the defaults still work.
    }
    onChange(current);
    return {
        get: () => current,
        set(key, value) {
            current = { ...current, [key]: value };
            try {
                localStorage.setItem(KEY, JSON.stringify(current));
            } catch {
                // Then the change lasts until the page closes.
            }
            onChange(current);
        },
    };
}
