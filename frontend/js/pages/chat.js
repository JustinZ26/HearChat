import { createChatController } from '../chat/chat-controller.js';
import { setupContactsDrawer } from '../chat/contacts-drawer.js';
import { onAction } from '../shared/dom.js';
import { isRecognitionSupported, listenOnce } from '../voice/recognition.js';
import { setupVoiceControl } from '../voice/voice-control.js';

const chat = createChatController();
const messageInput = document.querySelector('.message-input input');
const chatHeading = document.querySelector('.chat-header h4');
const voiceButton = document.querySelector('[data-action="voice-command"]');
const contactsDrawer = setupContactsDrawer();

async function sendTypedMessage() {
    const text = messageInput.value;
    messageInput.value = '';
    // Give the text back if it was not saved, unless something new was typed.
    if (!(await chat.sendMessage(text)) && !messageInput.value) messageInput.value = text;
}

async function dictateMessage(button) {
    if (!isRecognitionSupported()) {
        alert("Your browser doesn't support speech recognition.");
        return;
    }
    button.classList.add('recording');
    const { transcript, error } = await listenOnce();
    button.classList.remove('recording');
    if (transcript !== null) {
        messageInput.value = transcript;
        messageInput.focus(); // ready to review, then Enter to send
    } else if (error && error !== 'aborted') {
        alert(`Failed to record voice: ${error}`);
    }
}

document.querySelector('.contact-list').addEventListener('click', (event) => {
    const item = event.target.closest('.contact');
    if (!item) return;
    contactsDrawer.close();
    chat.openContact(item.dataset.name);
    // Tells screen readers which chat opened, and puts Tab at its start.
    chatHeading.focus();
});

messageInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) sendTypedMessage();
});

onAction('send', sendTypedMessage);
onAction('dictate', dictateMessage);
onAction('attach', () => alert('Attachment feature clicked'));
onAction('image', () => alert('Image upload feature clicked'));
onAction('call', () => (window.location.href = 'call.html'));
onAction('video-call', () => (window.location.href = 'video-call.html'));
onAction('contact-info', () => (window.location.href = 'contact-info.html'));

const voice = setupVoiceControl(chat, {
    onListeningChange: (listening) => voiceButton.classList.toggle('recording', listening),
});
onAction('voice-command', voice.start);

document.addEventListener('keydown', (event) => {
    // `code` is the physical key: Option+V types a symbol on macOS.
    if (event.code === 'KeyV' && event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!event.repeat) voice.start();
    } else if (event.key === 'Escape') {
        voice.stop();
        contactsDrawer.close({ returnFocus: true });
    }
});

chat.start();
