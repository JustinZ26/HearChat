import { getScreen, highlightMessage, showScreen } from '../chat/chat-view.js';
import { formatAgo } from '../shared/time.js';
import { choosePerson, getChoices } from './choose.js';
import { createConversation } from './conversation.js';
import { findNamed, matchName, parseNumber } from './names.js';
import { createSettingsFlows } from './settings-flows.js';
import { askForName } from './sign-in-flow.js';
import { tones } from './tones.js';
import { guess, isNo, isYes, parseRead, tidy, understand, wantsChange } from './understand.js';

const MESSAGES_AT_ONCE = 5; // read before asking whether to go on
const LAST_MESSAGES = 3;
const CONFIRM_HINT = 'Say “yes”, “no”, “change” or “add”.';

// Two parts at most, with at most five choices each: nobody can remember nine.
const HELP = {
    settings: [
        'Say “faster”, “louder”, “bigger text”, “dark mode”, or “go back”.',
        'Say “mute” if you use a screen reader, “speed” and a number, “undo”, or “log out”.',
    ],
    chat: [
        'Say “reply”, “read”, “take it back”, or “go back”.',
        'Say “open” or “message” and a name, “older”, “who’s online”, or “settings”.',
    ],
    list: [
        'Say “read”, “open” and a name, “message” and a name, or “settings”.',
        'Say “what’s new”, “who’s online”, “repeat”, or “stop listening”.',
    ],
};
const HINTS = {
    settings: 'Try “faster”, “dark mode” or “go back”.',
    chat: 'Try “reply”, “read” or “go back”.',
    list: 'Try “read”, “open” and a name, or “help”.',
    join: 'Say your name.',
};

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/**
 * Everything HearChat can do by voice. Buttons run the same flows, so nothing works by
 * mouse alone. `chat` is the object from chat/chat-controller.js.
 */
export function createVoiceControl({ chat, preferences, show, showName }) {
    let undo = null; // reverses the latest action
    let lastSent = null; // the message "take it back" means
    let cameFrom = null; // the chat to return to when settings close
    let oldestRead = null; // id of the message where "older" continues
    const waitingNews = new Set(); // usernames
    const setUndo = (flow) => (undo = flow);

    const settings = createSettingsFlows({ preferences, setUndo });
    const conversation = createConversation({
        obey,
        tellNews,
        hasNews: () => waitingNews.size > 0,
        getHint: () => HINTS[getScreen()],
        getPreferences: preferences.get,
        show,
    });

    /** The person whose chat is in front, or null. */
    const viewed = () => (getScreen() === 'chat' ? chat.getCurrent() : null);
    const withUnread = () => chat.getPeople().filter((p) => p.unread);

    const flows = {
        ...settings.flows,
        help,
        confirm,
        takeBack,
        undo: async (session) => {
            if (undo) await undo(session);
            else await session.say('There is nothing to undo.');
        },
        repeat: (session) =>
            session.say(conversation.lastSaid() || 'I have not said anything yet.'),
        startListening: (session) => session.say('I’m listening.'),
        async stopListening(session) {
            await session.say(
                'Okay, I stopped listening. Press Alt V or hold the screen to talk again.',
            );
            conversation.stop();
        },
        logOut,
        settings: openSettings,
        whoIsOnline,
        isOnline,
        where: (session) => session.say(whereAmI()),
        whatsNew: (session) =>
            session.say(`${summary()}${withUnread().length ? ' Say “read” to hear them.' : ''}`),
        back: goBack,
        older: readOlder,
        read,
        readLast: (session) => read(session, { who: 'last' }),
        readMessage: (session, { message }) => readOut(session, [message]),
        reply,
        send,
        open,
        call: (session) =>
            session.say('HearChat can’t make calls. Say “message” and a name to write instead.'),
        nothing: (session) => session.say('Okay.'),
    };

    // ---------------------------------------------------------------- understanding

    async function obey(session, phrase) {
        const intent = understand(phrase);
        if (intent) {
            await flows[intent.name](session, intent);
            return;
        }
        const { found, rest } = matchName(phrase, chat.getPeople());
        if (found.length && !rest) await open(session, { who: phrase });
        else await suggest(session, phrase);
    }

    /** Unsure what was meant: offer guesses instead of a dead end. */
    async function suggest(session, phrase) {
        const named = findNamed(phrase, chat.getPeople());
        const guesses = guess(phrase, named?.username);
        if (!guesses.length) {
            await session.say(
                `I heard “${phrase}”. I don’t know that one. Say “help” to hear what you can say.`,
            );
            return;
        }
        const isOnly = guesses.length === 1;
        const options = guesses.map(({ description }, i) => `${i + 1}, ${description}`).join('. ');
        const answer = await session.ask(
            isOnly
                ? `I heard “${phrase}”. Do you want to ${guesses[0].description}?`
                : `I heard “${phrase}”. Do you want to: ${options}? Say a number.`,
            { hint: isOnly ? 'Say “yes” or “no”.' : 'Say a number, or “cancel”.' },
        );
        if (typeof answer !== 'string') return;
        const picked = isOnly && isYes(answer) ? guesses[0] : guesses[parseNumber(answer) - 1];
        if (picked) await flows[picked.intent.name](session, picked.intent);
        else if (isNo(answer)) await session.say('Okay.');
        else await obey(session, answer);
    }

    function help(session) {
        const [first, second] = HELP[getScreen()] ?? HELP.list;
        const isSecondTime = conversation.lastSaid().startsWith(first);
        return session.say(isSecondTime ? second : `${first} For more, ask for help again.`);
    }

    // ---------------------------------------------------------------- moving around

    function summary() {
        const people = withUnread();
        if (!people.length) return 'No new messages.';
        const listed = people
            .slice(0, MESSAGES_AT_ONCE)
            .map((p) => `${plural(p.unread, 'new message')} from ${p.username}`);
        const others = people.length - listed.length;
        if (others)
            listed.push(`more from ${plural(others, 'other person').replace('persons', 'people')}`);
        return `You have ${listed.join(', and ')}.`;
    }

    function whereAmI() {
        if (getScreen() === 'settings') return 'You are in settings.';
        const person = viewed();
        if (!person) return `You are in your chats. ${summary()}`;
        const status = person.online ? 'online' : 'offline';
        return `You are chatting with ${person.username}, who is ${status}.`;
    }

    async function whoIsOnline(session) {
        const names = chat
            .getPeople()
            .filter((p) => p.online)
            .map((p) => p.username);
        await session.say(
            names.length
                ? `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} online.`
                : 'Nobody else is online.',
        );
    }

    async function isOnline(session, { who }) {
        const person = await findPerson(session, who);
        if (person) {
            await session.say(`${person.username} is ${person.online ? 'online' : 'offline'}.`);
        } else await session.say('Okay.');
    }

    async function openSettings(session) {
        if (getScreen() !== 'settings') cameFrom = viewed()?.username ?? null;
        showScreen('settings');
        await session.say(
            `Settings. ${settings.summary()} Say “help” to hear what you can change, or “go back”.`,
        );
    }

    async function goBack(session) {
        if (getScreen() === 'settings' && cameFrom && chat.getCurrent()?.username === cameFrom) {
            showScreen('chat');
            await session.say(`Settings closed. Back in the chat with ${cameFrom}.`);
            return;
        }
        chat.closeChat();
        showScreen('list');
        const people = chat.getPeople();
        if (!people.length) {
            await session.say('Your chats. No one else has joined yet.');
            return;
        }
        const { choices, hasNext } = getChoices(people, 0);
        const listed = choices.map(
            (p, i) => `${i + 1}, ${p.username}${p.unread ? `, ${p.unread} new` : ''}.`,
        );
        const more = hasNext ? ` And ${people.length - choices.length} more.` : '';
        await session.say(`Your chats. ${listed.join(' ')}${more} Say “open” and a name.`);
    }

    /** Asks if the name is unclear. Resolves to a person or null. */
    async function findPerson(session, who, question = 'Who do you mean?') {
        const everyone = chat.getPeople();
        if (!everyone.length) return null;
        const { found } = who ? matchName(who, everyone) : { found: [] };
        const intro = who && !found.length ? `I’m not sure who “${who}” is.` : question;
        return choosePerson(session, found, everyone, intro);
    }

    /** `username` comes from a button, `who` from speech. */
    async function open(session, { username, who }) {
        if (!chat.getPeople().length) {
            await session.say('No one else has joined yet.');
            return;
        }
        const person = username
            ? chat.findPerson(username)
            : await findPerson(session, who, 'Who do you want to open?');
        if (!person) {
            await session.say('Okay, staying here.');
            return;
        }
        if (!(await enter(session, person.username))) return;
        const { unread } = chat.getCurrent();
        const heading = `Chat with ${person.username}.`;
        if (unread) {
            await session.say(`${heading} ${plural(unread, 'new message')}.`);
            await readNew(session);
            return;
        }
        const draft = chat.getDraft(person.username) ? ' You have an unsent draft.' : '';
        await session.say(`${heading} Nothing new.${draft} Say “reply”, or “read”.`);
    }

    /** Shows a chat. Says so and resolves to false if it could not be loaded. */
    async function enter(session, username) {
        if (chat.getCurrent()?.username === username) {
            showScreen('chat');
            return true;
        }
        oldestRead = null;
        const loading = chat.openChat(username);
        showScreen('chat');
        const loaded = await loading;
        session.check();
        if (!loaded) await session.say('Could not load this chat.');
        return loaded;
    }

    // ---------------------------------------------------------------- reading

    async function readOut(session, messages) {
        let speaker = null;
        try {
            for (const message of messages) {
                const { id, from, text, sentAt } = message;
                highlightMessage(id);
                const name = from === chat.getMe() ? 'You' : from;
                const intro = name === speaker ? '' : `${name}, ${formatAgo(new Date(sentAt))}: `;
                await session.say(intro + text);
                speaker = name;
            }
        } finally {
            highlightMessage(null);
        }
    }

    /** Reads what is new in the open chat, a few messages at a time. */
    async function readNew(session) {
        const { username } = chat.getCurrent();
        const unread = chat.getUnread();
        const batch = unread.slice(0, MESSAGES_AT_ONCE);
        await readOut(session, batch);
        oldestRead = batch[0]?.id ?? null;
        // Only what was really heard counts as read.
        await chat.markRead(batch.at(-1)?.id);
        session.check();

        const left = unread.length - batch.length;
        const next = withUnread().find((p) => p.username !== username);
        const closing = { remember: false };
        if (left > 0) await session.say(`${left} more. Say “read” to go on.`, closing);
        else if (next) {
            await session.say(
                `That’s all from ${username}. Say “reply”, or “read” for ${next.username}.`,
                closing,
            );
        } else await session.say('That’s all. Say “reply” to answer.', closing);
    }

    async function read(session, { who: text = '' }) {
        const { count, who } = parseRead(text, parseNumber);
        if (who) {
            const person = await findPerson(session, who);
            if (!person) {
                await session.say('Okay.');
                return;
            }
            if (!(await enter(session, person.username))) return;
        }
        const person = viewed();
        if (count && person) {
            await readLast(session, count);
        } else if (person?.unread) {
            await readNew(session);
        } else if (!who && withUnread().length) {
            const [{ username }] = withUnread();
            if (await enter(session, username)) await readNew(session);
        } else if (person) {
            if (!chat.getMessages().length) {
                await session.say(`There are no messages with ${person.username} yet.`);
                return;
            }
            await session.say('Nothing new. Here are the last messages.');
            await readLast(session, LAST_MESSAGES);
        } else {
            await session.say('No new messages. Say “open” and a name to hear an older chat.');
        }
    }

    async function readLast(session, count) {
        while (chat.getMessages().length < count && chat.hasOlder()) {
            if (!(await chat.loadOlder())) break;
            session.check();
        }
        const messages = chat.getMessages().slice(-count);
        oldestRead = messages[0]?.id ?? null;
        await readOut(session, messages);
        await chat.markRead();
        session.check();
    }

    async function readOlder(session) {
        if (!viewed()) {
            await session.say('Open a chat first. Say “open” and a name.');
            return;
        }
        const before = () => {
            const messages = chat.getMessages();
            const start = oldestRead ?? messages.at(-LAST_MESSAGES)?.id ?? 0;
            return messages.filter((m) => m.id < start);
        };
        if (before().length < LAST_MESSAGES && chat.hasOlder()) {
            const loaded = await chat.loadOlder();
            session.check();
            if (!loaded) {
                await session.say('Could not load older messages.');
                return;
            }
        }
        const messages = before().slice(-LAST_MESSAGES);
        if (!messages.length) {
            await session.say('There are no older messages.');
            return;
        }
        oldestRead = messages[0].id;
        await readOut(session, messages);
    }

    // ---------------------------------------------------------------- writing

    async function reply(session, { body = '' }) {
        const person = viewed();
        // "Answer Erlangga" names a person; it is not the message.
        const { found, rest } = matchName(body, chat.getPeople());
        if (body && found.length === 1 && !rest) await compose(session, found[0].username);
        else if (person) await compose(session, person.username, body);
        else await send(session, { who: '', body });
    }

    async function send(session, { who, body }) {
        const everyone = chat.getPeople();
        if (!everyone.length) {
            await session.say('No one else has joined yet.');
            return;
        }
        const { found, rest } = who ? matchName(who, everyone) : { found: [], rest: '' };
        const question = who && !found.length ? 'I’m not sure who that is for.' : 'Who is it for?';
        const person = await choosePerson(session, found, everyone, question);
        if (!person) {
            await session.say('Okay, no message.');
            return;
        }
        const text = rest
            .replace(/^(?:a |another )?(?:new )?(?:message|text)\b\s*/i, '')
            .replace(/^(?:that|saying|and say)\s+/i, '');
        await compose(session, person.username, body ?? text);
    }

    /** Asks for the text if needed, reads it back and sends it only after a clear yes. */
    async function compose(session, username, body = '') {
        if (!(await enter(session, username))) return;
        let text = tidy(body) || chat.getDraft(username);
        if (!text) {
            const heard = await session.ask(`What do you want to say to ${username}?`, {
                hint: 'Say your message.',
            });
            if (typeof heard !== 'string') {
                await session.say('I didn’t hear a message. Say “reply” to try again.');
                return;
            }
            if (/^(?:cancel|never ?mind)\.?$/i.test(heard.trim())) {
                await session.say('Okay, no message.');
                return;
            }
            text = tidy(heard);
        }

        let note = '';
        let silences = 0;
        for (;;) {
            chat.setDraft(username, text); // an interruption never loses the message
            await session.say(`${note}To ${username}: “${text}” Send it?`);
            const answer = await session.listen({ hint: CONFIRM_HINT });
            note = '';
            if (typeof answer !== 'string') {
                silences += 1;
                if (silences < 2) {
                    note = `${CONFIRM_HINT} `;
                    continue;
                }
                await session.say(
                    `Not sent. I kept it as a draft to ${username}. Say “reply” to finish it.`,
                );
                return;
            }
            silences = 0;
            const extra = answer.trim().match(/^add\b\s*(.*)$/i);
            if (isYes(answer)) {
                await deliver(session, username, text);
                return;
            }
            if (extra) {
                const more = extra[1] || (await session.ask('What do you want to add?'));
                if (typeof more === 'string') {
                    text = `${text.replace(/([^.?!])$/, '$1.')} ${tidy(more)}`;
                }
            } else if (wantsChange(answer)) {
                const fresh = await session.ask('Say the new message.');
                if (typeof fresh === 'string') text = tidy(fresh);
            } else if (isNo(answer)) {
                chat.setDraft(username, '');
                setUndo((later) => compose(later, username, text));
                await session.say('Not sent. Say “undo” if you want it back.');
                return;
            } else note = `${CONFIRM_HINT} `;
        }
    }

    /** Sends a message and says how it went; the text stays a draft if it failed. */
    async function deliver(session, username, text, done = 'Sent') {
        const { message, error } = await chat.sendMessage(username, text);
        if (error) {
            chat.setDraft(username, text);
            session.check();
            await session.say(`${error} I kept it as a draft.`);
            return;
        }
        // Unless something new was typed meanwhile.
        if (chat.getDraft(username).trim() === text.trim()) chat.setDraft(username, '');
        lastSent = message;
        setUndo((later) => takeBack(later));
        tones.sent();
        session.check();
        await session.say(`${done} to ${username}.`);
    }

    async function takeBack(session) {
        const me = chat.getMe();
        const inChat = viewed() && chat.getMessages().findLast((m) => m.from === me);
        const message = lastSent ?? inChat;
        if (!message) {
            await session.say('There is no message of yours to take back.');
            return;
        }
        const { id, to, text } = message;
        const worked = await chat.deleteMessage(id);
        session.check();
        if (!worked) {
            await session.say('The message could not be taken back.');
            return;
        }
        lastSent = null;
        setUndo((later) => deliver(later, to, text, 'Sent again'));
        await session.say(
            `Taken back: “${text}” It is deleted for you and ${to}. Say “undo” to send it again.`,
        );
    }

    /** A "yes" after the question was interrupted: ask again, never pretend it was sent. */
    async function confirm(session) {
        const person = viewed();
        if (person && chat.getDraft(person.username)) await compose(session, person.username);
        else await session.say('There is nothing waiting to be sent.');
    }

    // ---------------------------------------------------------------- account

    function forgetUser() {
        undo = null;
        lastSent = null;
        cameFrom = null;
        oldestRead = null;
        waitingNews.clear();
    }

    async function logOut(session) {
        const answer = await session.ask(`Log out of ${chat.getMe()}?`, {
            hint: 'Say “yes” or “no”.',
        });
        if (typeof answer !== 'string' || !isYes(answer)) {
            await session.say('Okay, you are still signed in.');
            return;
        }
        const worked = await chat.logOut();
        session.check();
        if (!worked) {
            await session.say('Could not log out. Is the server running?');
            return;
        }
        forgetUser();
        await askAndSignIn(session, 'You are logged out. ');
    }

    async function askAndSignIn(session, note = '') {
        showScreen('join');
        const username = await askForName(session, { showName, note });
        await signIn(session, username);
    }

    async function signIn(session, username) {
        const result = await chat.signIn(username);
        session.check();
        if (result === 'failed') {
            await askAndSignIn(session, 'Could not sign in. Is the server running? ');
            return;
        }
        forgetUser();
        showScreen('list');
        await greet(session);
    }

    async function greet(session) {
        const invitation = withUnread().length
            ? 'Say “read” to hear them, or “help”.'
            : 'Say “help” to hear what you can say.';
        await session.say(`Hi ${chat.getMe()}. ${summary()} ${invitation}`);
    }

    // ---------------------------------------------------------------- news

    /** In the open chat messages are read out; for other chats only the sender is named. */
    async function tellNews(session) {
        const usernames = [...waitingNews];
        waitingNews.clear();
        for (const username of usernames) {
            if (username === CONNECTION) {
                await session.say(
                    isConnected ? 'Connected again.' : 'Connection lost. Reconnecting.',
                    { remember: false },
                );
                continue;
            }
            const person = chat.findPerson(username);
            if (!person?.unread) continue;
            tones.news();
            const isInFront = viewed()?.username === username;
            if (isInFront && document.visibilityState === 'visible') await readNew(session);
            else {
                await session.say(
                    `New message from ${username}. Say “read ${username}” to hear it.`,
                );
            }
        }
    }

    const CONNECTION = Symbol('connection');
    let isConnected = true;
    let hasBegun = false; // browsers allow no sound before the first key press or tap
    function addNews(item) {
        waitingNews.add(item);
        if (hasBegun) conversation.notify();
    }

    // Two pages cannot share the microphone, and a hidden one should not listen.
    let resumeWhenVisible = false;
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            resumeWhenVisible = conversation.isOn();
            if (resumeWhenVisible) conversation.stop();
        } else if (resumeWhenVisible) conversation.start();
    });

    return {
        /** Runs after the first key press or tap. `status` is what chat.start() returned. */
        begin(status) {
            hasBegun = true;
            waitingNews.clear(); // the greeting covers it
            return conversation.start(async (session) => {
                let result = status;
                if (result === 'failed') {
                    result = await chat.start();
                    session.check();
                }
                if (result === 'ready') await greet(session);
                else if (result === 'signed-out')
                    await askAndSignIn(session, 'Welcome to HearChat. ');
                else {
                    await session.say(
                        'Could not load your chats. Is the server running? Reload the page to try again.',
                    );
                }
            });
        },
        /** Interrupts and listens. */
        talk: () => conversation.start(),
        /** Does what saying `phrase` does; for buttons. */
        press: (phrase) => conversation.start((session) => obey(session, phrase)),
        openChat: (username) => conversation.start((session) => open(session, { username })),
        readMessage: (message) => conversation.start((session) => readOut(session, [message])),
        sendTyped: (username, text) =>
            conversation.start((session) => deliver(session, username, text)),
        signIn: (username) => conversation.start((session) => signIn(session, username)),
        /** Stops talking and listens again. */
        hush() {
            if (conversation.isOn())
                conversation.start((session) => session.say('Okay.', { remember: false }));
        },
        say: (text) => conversation.start((session) => session.say(text)),
        isOn: conversation.isOn,
        addMessageNews: (usernames) => usernames.forEach(addNews),
        setConnected(value) {
            isConnected = value;
            // Lost and restored before it could be told: nothing to tell.
            if (waitingNews.delete(CONNECTION)) return;
            addNews(CONNECTION);
        },
        signedOut() {
            forgetUser();
            if (hasBegun) {
                conversation.start((session) => askAndSignIn(session, 'You are signed out. '));
            } else showScreen('join');
        },
    };
}
