import { playListeningCue } from './listening-cue.js';

const getRecognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;

export const isRecognitionSupported = () => Boolean(getRecognition());

let active;

export const stopListening = () => active?.abort();

/**
 * Listens for one phrase. Resolves to { transcript, error }; transcript is null
 * when nothing was heard. Starting a new session cancels the previous one.
 */
export function listenOnce() {
    stopListening();

    return new Promise((resolve) => {
        const recognition = new (getRecognition())();
        active = recognition;
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        // Only the first call settles the promise; `onend` always follows the others.
        const finish = (transcript, error = null) => {
            if (active === recognition) active = undefined;
            resolve({ transcript, error });
        };
        recognition.onstart = playListeningCue;
        recognition.onresult = (event) => finish(event.results[0][0].transcript);
        recognition.onerror = (event) => finish(null, event.error);
        recognition.onend = () => finish(null);

        try {
            recognition.start();
        } catch (err) {
            finish(null, err.message);
        }
    });
}
