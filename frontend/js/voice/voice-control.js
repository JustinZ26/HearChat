import {
    describeUnread,
    findContactInSpeech,
    isYes,
    parseCommand,
    parseSpokenNumber,
} from './commands.js';
import { setupLongPress } from './long-press.js';
import { isRecognitionSupported, listenOnce, stopListening } from './recognition.js';
import { speak, stopSpeaking } from './speech.js';

const MAX_MESSAGES_TO_READ = 10;

const TEST_RESPONSES = [
    'Testing testing... one two three...',
    'Mic check complete!',
    'System online. All modules functional.',
    'Beep boop beep...',
    'System test passed!',
    'Boat goes binted',
    'Wooden shovel',
];

/** Thrown inside a voice flow when the user stopped it or started another command. */
class Cancelled extends Error {}

/**
 * Runs voice commands against the chat (the object from chat/chat-controller.js).
 * Holding the page starts one; the returned start and stop serve buttons and keys.
 */
export function setupVoiceControl(chat, { onListeningChange = () => {} } = {}) {
    const handlers = {
        reply,
        navigate,
        unread: ({ say }) => say(describeUnread(chat.getContacts())),
        who: ({ say }) => say(`You are currently chatting with ${chat.getCurrentContact()}`),
        message: readMessages,
        test: ({ say }) => say(TEST_RESPONSES[Math.floor(Math.random() * TEST_RESPONSES.length)]),
    };
    let currentRun = 0;

    function stop() {
        currentRun += 1;
        stopSpeaking();
        stopListening();
        onListeningChange(false);
    }

    async function start() {
        stop();
        try {
            await runCommand(createSession(currentRun));
        } catch (err) {
            if (!(err instanceof Cancelled)) throw err;
        }
    }

    // Flows talk through a session, so an outdated flow ends at its next step.
    function createSession(run) {
        const checkActive = () => {
            if (run !== currentRun) throw new Cancelled();
        };

        async function say(text) {
            checkActive();
            await speak(text);
            checkActive();
        }

        // Tells the user when nothing was heard, since they may not see the screen.
        async function listen() {
            checkActive();
            onListeningChange(true);
            const { transcript, error } = await listenOnce();
            checkActive();
            onListeningChange(false);
            if (transcript !== null) return transcript;
            if (error === 'aborted') throw new Cancelled(); // dictation took the microphone
            await say(
                error === 'not-allowed'
                    ? 'Please allow microphone access to use voice commands.'
                    : "I couldn't hear you. Start the voice command again to retry.",
            );
            throw new Cancelled();
        }

        return { say, listen };
    }

    async function runCommand(session) {
        if (!isRecognitionSupported()) {
            await session.say('Voice commands are not supported in this browser.');
            return;
        }
        const command = parseCommand(await session.listen());
        if (command) await handlers[command](session);
        else await session.say("Sorry, I don't know that command.");
    }

    async function reply({ say, listen }) {
        const contact = chat.getCurrentContact();
        await say('Recording your reply...');
        const text = await listen();
        await say(`Do you want to reply with "${text}"? Say yes or no.`);
        const answer = await listen();
        if (!isYes(answer)) {
            await say('Okay, reply cancelled.');
            return;
        }
        speak('Sending reply now');
        await chat.sendMessage(text, contact);
    }

    async function navigate({ say, listen }) {
        await say('Who do you want to chat with?');
        const answer = await listen();
        const contacts = chat.getContacts();
        let contact = findContactInSpeech(answer, contacts);
        if (!contact) {
            const options = contacts.map((c, i) => `${i + 1} for ${c.name}.`).join(' ');
            await say(`Contact not found! Please choose a contact by number. ${options}`);
            const choice = await listen();
            contact = contacts[parseSpokenNumber(choice) - 1];
        }
        if (!contact) {
            await say('Invalid number selection.');
            return;
        }
        await chat.openContact(contact.name);
        await say(`Successfully entered chat with ${contact.name}`);
    }

    async function readMessages({ say, listen }) {
        const contact = chat.getCurrentContact();
        await say('How many last messages do you want to read?');
        const answer = await listen();
        const count = parseSpokenNumber(answer);
        if (!count || count > MAX_MESSAGES_TO_READ) {
            await say(`Please say a number between 1 and ${MAX_MESSAGES_TO_READ}.`);
            return;
        }
        try {
            const messages = (await chat.getMessages(contact)).slice(-count);
            await say(`Reading last ${messages.length} messages with ${contact}`);
            for (const { from, text, time } of messages) {
                await say(`At ${time}, ${from === 'me' ? 'you' : contact} said: ${text}`);
            }
        } catch (err) {
            if (err instanceof Cancelled) throw err;
            console.error(err);
            await say('Failed to load messages.');
        }
    }

    setupLongPress(start);
    return { start, stop };
}
