import { speechRate, speechVolume } from '../shared/preferences.js';

const PREFERRED_VOICES = ['Female', 'Jenny', 'Microsoft Zira'];
const VOICE_LOAD_TIMEOUT_MS = 1000;
// Without an installed voice, some browsers never report the end of speech.
const MAX_MS_PER_LETTER = 130;
const EXTRA_MS = 4000;
// Time a screen reader gets before the microphone opens.
const READING_MS_PER_LETTER = 55;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Browsers may load voices late, or never report any; do not wait forever.
function loadVoices() {
    const voices = speechSynthesis.getVoices();
    if (voices.length) return Promise.resolve(voices);

    return new Promise((resolve) => {
        const done = () => resolve(speechSynthesis.getVoices());
        speechSynthesis.addEventListener('voiceschanged', done, { once: true });
        setTimeout(done, VOICE_LOAD_TIMEOUT_MS);
    });
}

let generation = 0;

export function stopSpeaking() {
    generation += 1;
    window.speechSynthesis?.cancel();
}

/** Splits text into sentences, because some browsers cut off long speech. */
export const splitSentences = (text) => text.match(/[^.!?]+[.!?]*["”]?\s*|[.!?]+\s*/g) ?? [];

let utterance; // kept, so the browser does not drop it halfway

function speakSentence(text, voice, preferences) {
    return new Promise((resolve) => {
        utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = speechRate(preferences);
        utterance.volume = speechVolume(preferences);
        if (voice) utterance.voice = voice;
        utterance.onend = resolve;
        utterance.onerror = resolve;
        speechSynthesis.speak(utterance);
        setTimeout(resolve, EXTRA_MS + (text.length * MAX_MS_PER_LETTER) / utterance.rate);
    });
}

/**
 * Says text and resolves once it has finished. When the user muted HearChat, it goes to
 * the live region instead, so only their screen reader or braille display presents it.
 */
export async function speak(text, preferences) {
    const startedIn = generation;
    const isStopped = () => startedIn !== generation;

    if (!preferences.spoken || !('speechSynthesis' in window)) {
        const live = document.querySelector('.live');
        live.textContent = ''; // so that the same text is announced again
        await wait(80);
        if (isStopped()) return;
        live.textContent = text;
        await wait(text.length * READING_MS_PER_LETTER);
        return;
    }

    const voices = await loadVoices();
    const voice = voices.find((v) => PREFERRED_VOICES.some((name) => v.name.includes(name)));
    for (const sentence of splitSentences(text)) {
        if (isStopped()) return;
        await speakSentence(sentence, voice, preferences);
    }
}
