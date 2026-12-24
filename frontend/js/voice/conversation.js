import { afterWakeWord } from './understand.js';
import { openMicrophone } from './recognition.js';
import { speak, stopSpeaking } from './speech.js';
import { tones } from './tones.js';

/** Thrown inside a flow when the user interrupted it. */
export class Cancelled extends Error {}

const NEWS = Symbol('news');
const SILENCES_BEFORE_WAITING = 2;
const SHORT_LISTEN_MS = 400;
const RETRY_MS = 1000;

const PROBLEMS = {
    missing: 'This browser can’t hear you. Open HearChat in Chrome or Edge to use your voice.',
    'not-allowed':
        'I can’t use the microphone. Allow it for this page in your browser, then press Alt V.',
    'service-not-allowed':
        'I can’t use the microphone. Allow it for this page in your browser, then press Alt V.',
    'audio-capture': 'I can’t find a microphone. Connect one, then press Alt V.',
    network: 'I can’t understand speech without an internet connection.',
};

/**
 * The hands-free conversation: speak, listen, act, repeat.
 *
 * `obey(session, phrase)` acts on a phrase and `tellNews(session)` tells what is waiting.
 * Flows talk through their session; once interrupted, its next step throws Cancelled.
 * `show({ state, status, words })` updates the panel and `getHint()` says what fits now.
 */
export function createConversation({ obey, tellNews, hasNews, getHint, getPreferences, show }) {
    let run = 0; // the session that may talk
    let isOn = false;
    let isAwake = false; // otherwise only the wake word counts
    let problem = null; // why the microphone cannot be used
    let ear = null; // the open listen: { end, canInterrupt }
    let lastSaid = '';

    function interrupt() {
        run += 1;
        stopSpeaking();
        ear?.end(null);
    }

    function createSession() {
        const mine = run;
        const check = () => {
            if (mine !== run) throw new Cancelled();
        };

        /** `remember: false` keeps "repeat" on the last thing that mattered. */
        async function say(text, { remember = true } = {}) {
            check();
            if (remember) lastSaid = text;
            show({ state: 'speaking', status: 'Speaking', words: text });
            await speak(text, getPreferences());
            check();
        }

        /** Resolves to a phrase, null for silence, or NEWS. */
        async function listen({ hint = getHint(), waiting = false } = {}) {
            check();
            const cannotHear = () =>
                show({ state: 'off', status: 'I can’t hear you', words: PROBLEMS[problem] });
            if (problem) cannotHear();
            else if (waiting) {
                show({
                    state: 'waiting',
                    status: 'Waiting',
                    words: 'Say “hey chat”, or press Alt+V.',
                });
            } else {
                show({ state: 'listening', status: 'Listening', words: hint });
                tones.yourTurn();
            }

            const heard = await new Promise((resolve) => {
                let microphone;
                const end = (value) => {
                    if (ear?.end !== end) return;
                    ear = null;
                    microphone?.close();
                    resolve(value);
                };
                ear = { end, canInterrupt: waiting || Boolean(problem) };
                if (problem) return; // the buttons and keys still work
                microphone = openMicrophone({
                    onInterim: (words) => {
                        if (!waiting && mine === run) show({ words });
                    },
                });
                microphone.result.then((result) => {
                    if (result.problem && ear?.end === end) problem = result.problem;
                    end(result.text);
                });
            });
            check();
            if (typeof heard === 'string' && !waiting) {
                tones.heardYou();
                show({ words: `You said: ${heard}` });
            }
            return heard;
        }

        /** Asks a question, once more after silence. Resolves to the answer or null. */
        async function ask(question, options) {
            await say(question);
            const answer = await listen(options);
            if (typeof answer === 'string' || problem) return answer;
            await say(`I didn’t hear anything. ${question}`, { remember: false });
            return listen(options);
        }

        return { say, listen, ask, check };
    }

    /** Runs a flow; an interruption ends it silently. */
    async function guard(flow) {
        try {
            await flow(createSession());
        } catch (err) {
            if (!(err instanceof Cancelled)) throw err;
        }
    }

    async function converse(session) {
        let silences = 0;
        let toldProblem = false;
        for (;;) {
            session.check();
            if (hasNews()) {
                await tellNews(session);
                isAwake = true;
                silences = 0;
            }
            if (problem && !toldProblem) {
                toldProblem = true;
                await session.say(PROBLEMS[problem], { remember: false });
            }
            const startedAt = Date.now();
            const heard = await session.listen({ waiting: !isAwake });
            if (heard === NEWS) continue;
            if (heard === null) {
                if (problem) continue;
                silences += 1;
                if (isAwake && silences >= SILENCES_BEFORE_WAITING) {
                    isAwake = false;
                    await session.say('I’ll wait. Say “hey chat” when you need me.', {
                        remember: false,
                    });
                } else if (Date.now() - startedAt < SHORT_LISTEN_MS) {
                    // Another page may hold the microphone; do not fight over it.
                    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
                }
                continue;
            }
            const called = afterWakeWord(heard);
            if (!isAwake && called === null) continue;
            silences = 0;
            isAwake = true;
            const phrase = called ?? heard;
            if (phrase) await obey(session, phrase);
            else await session.say('Yes?', { remember: false });
        }
    }

    return {
        isOn: () => isOn,
        lastSaid: () => lastSaid,

        /** Interrupts whatever is going on, runs `flow` if there is one, then listens. */
        start(flow) {
            interrupt();
            isOn = true;
            isAwake = true;
            problem = null; // the user may have fixed it
            return guard(async (session) => {
                await flow?.(session);
                await converse(session);
            });
        },

        /** Stops talking and listening. */
        stop({ quiet = false } = {}) {
            interrupt();
            isOn = false;
            if (quiet) return;
            show({
                state: 'off',
                status: 'Voice is off',
                words: 'Press Alt+V or hold the screen to talk.',
            });
        },

        /** Tells news now if nobody is talking; otherwise the conversation gets to it. */
        notify() {
            if (isOn) {
                if (ear?.canInterrupt) ear.end(NEWS);
                return;
            }
            // Listening is off, and stays off.
            interrupt();
            guard(async (session) => {
                await tellNews(session);
                this.stop();
            });
        },
    };
}
