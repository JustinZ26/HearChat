const getRecognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;

// Trying again right away does not help with these.
const LASTING_ERRORS = ['not-allowed', 'service-not-allowed', 'audio-capture', 'network'];
const SETTLE_MS = 250; // a result can still follow the end of the recording

/**
 * Opens the microphone for one phrase. `result` resolves to { text } or, when nothing was
 * heard, { text: null }, with `problem` set if the microphone cannot be used at all.
 */
export function openMicrophone({ onInterim = () => {} } = {}) {
    const Recognition = getRecognition();
    if (!Recognition) {
        return { result: Promise.resolve({ text: null, problem: 'missing' }), close() {} };
    }

    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let settle;
    const result = new Promise((resolve) => (settle = resolve));
    recognition.onresult = ({ results }) => {
        const latest = results[results.length - 1];
        const text = latest[0].transcript.trim();
        if (latest.isFinal) settle({ text: text || null });
        else onInterim(text);
    };
    recognition.onerror = ({ error }) => {
        if (LASTING_ERRORS.includes(error)) settle({ text: null, problem: error });
    };
    recognition.onend = () => setTimeout(() => settle({ text: null }), SETTLE_MS);

    try {
        recognition.start();
    } catch {
        settle({ text: null, problem: 'not-allowed' });
    }
    return {
        result,
        close() {
            recognition.abort();
            settle({ text: null });
        },
    };
}
