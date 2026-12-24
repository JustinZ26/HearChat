const PREFERRED_VOICES = ['Female', 'Jenny', 'Microsoft Zira'];
const VOICE_LOAD_TIMEOUT_MS = 1000;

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

/** Stops speaking and drops everything queued. */
export function stopSpeaking() {
    generation += 1;
    window.speechSynthesis?.cancel();
}

/** Queues text to be read aloud. Resolves once it finishes or cannot be spoken. */
export async function speak(text) {
    if (!('speechSynthesis' in window)) return;
    const startedIn = generation;
    const voices = await loadVoices();
    if (startedIn !== generation) return; // stopped while voices were loading

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    const voice = voices.find((v) => PREFERRED_VOICES.some((name) => v.name.includes(name)));
    if (voice) utterance.voice = voice;

    await new Promise((resolve) => {
        utterance.onend = resolve;
        utterance.onerror = resolve;
        speechSynthesis.speak(utterance);
    });
}
