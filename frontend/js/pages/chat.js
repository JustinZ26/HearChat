import { createChatController } from '../chat/chat-controller.js';
import { getScreen, showScreen } from '../chat/chat-view.js';
import { onAction } from '../shared/dom.js';
import { createPreferences, valueText } from '../shared/preferences.js';
import { checkUsername } from '../shared/username.js';
import { setupLongPress } from '../voice/long-press.js';
import { createVoiceControl } from '../voice/voice-control.js';

const $ = (selector) => document.querySelector(selector);
const cover = $('.cover');
const compose = $('.compose');
const messageInput = $('.compose input');
const joinForm = $('.join');
const usernameInput = $('#username');
const usernameError = $('#username-error');

/** Shows the preferences on the page and in the settings panel. */
function showPreferences(values) {
    document.documentElement.dataset.theme = values.theme;
    document.documentElement.dataset.size = values.size;
    for (const [key, toText] of Object.entries(valueText)) {
        $(`[data-value="${key}"]`).textContent = toText(values);
    }
    const setSwitch = (name, isOn, phrase) => {
        const button = $(`[data-switch="${name}"]`);
        button.setAttribute('aria-checked', String(isOn));
        button.dataset.phrase = phrase;
    };
    setSwitch('spoken', values.spoken, values.spoken ? 'mute' : 'unmute');
    const isDark = values.theme === 'dark';
    setSwitch('theme', isDark, isDark ? 'light mode' : 'dark mode');
}

/** Updates the voice panel; parts left out stay as they are. */
function showVoice({ state, status, words }) {
    if (state) $('.voice').dataset.state = state;
    if (status) $('.voice-status').textContent = status;
    if (words !== undefined) $('.voice-words').textContent = words;
}

const chat = createChatController({
    onNews: (usernames) => voice.addMessageNews(usernames),
    onConnection: (isConnected) => voice.setConnected(isConnected),
    onSignedOut: () => voice.signedOut(),
    onSelectPerson: (username) => voice.openChat(username),
    onSelectMessage: (message) => voice.readMessage(message),
});
const voice = createVoiceControl({
    chat,
    preferences: createPreferences(showPreferences),
    show: showVoice,
    showName: (username) => (usernameInput.value = username),
});

const starting = chat.start().then((status) => {
    if (status === 'signed-out') showScreen('join', { focus: false });
    else showScreen(chat.getCurrent() ? 'chat' : 'list', { focus: false });
    return status;
});

async function begin() {
    if (cover.hidden) return;
    cover.hidden = true;
    voice.begin(await starting);
}

onAction('begin', begin);
onAction('talk', voice.talk);
onAction('say', (button) => voice.press(button.dataset.phrase));
onAction('load-older', async () => {
    if (!(await chat.loadOlder({ focus: true }))) voice.say('Could not load older messages.');
});
setupLongPress(() => {
    if (cover.hidden) voice.talk();
});

$('.find input').addEventListener('input', (event) => chat.search(event.target.value));

messageInput.addEventListener('input', () => {
    chat.setDraft(chat.getCurrent().username, messageInput.value);
});
// Going to the messages or the text box means the user is using this chat.
for (const area of [$('.messages'), compose]) {
    area.addEventListener('focusin', () => chat.markRead());
}
compose.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (text) voice.sendTyped(chat.getCurrent().username, text);
    else voice.press('reply');
});

joinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const { username, error } = checkUsername(usernameInput.value);
    usernameError.hidden = !error;
    usernameError.textContent = error ?? '';
    if (error) {
        usernameInput.setAttribute('aria-invalid', 'true');
        usernameInput.focus();
        voice.say(error);
        return;
    }
    usernameInput.removeAttribute('aria-invalid');
    voice.signIn(username);
});

document.addEventListener('keydown', (event) => {
    const { key, code, target } = event;
    if (!cover.hidden) {
        // Tab and modifiers belong to the browser and to screen readers.
        if (['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(key)) return;
        if (event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        begin();
        return;
    }
    // `code` is the physical key: Option+V types a symbol on macOS.
    if (code === 'KeyV' && event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!event.repeat) voice.talk();
    } else if (key === 'Escape') {
        voice.hush();
    } else if (key === ' ' && !voice.isOn() && target === document.body && !event.repeat) {
        event.preventDefault();
        voice.talk();
    }
});

// The browser may bring back an old copy of this page after logging out.
window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
});

if (getScreen() !== 'join') cover.focus();
