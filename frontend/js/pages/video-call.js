import { createCallSimulator } from '../shared/call-simulator.js';
import { getCurrentContact, setCurrentContact } from '../shared/current-contact.js';
import { onAction } from '../shared/dom.js';

const nameEl = document.querySelector('.caller-info h3');
const historyPanel = document.querySelector('.video-call-history');
const simulateCall = createCallSimulator({
    nameEl,
    statusEl: document.querySelector('.call-status'),
});

onAction('switch-camera', () => alert('Camera switched'));
onAction('video-off', (button) => {
    alert(`Video has been ${button.classList.toggle('active') ? 'turned off' : 'turned on'}`);
});
onAction('mute', (button) => {
    alert(`Microphone has been ${button.classList.toggle('active') ? 'muted' : 'unmuted'}`);
});
onAction('show-history', () => historyPanel.classList.remove('hidden'));
onAction('close-history', () => historyPanel.classList.add('hidden'));

// The button inside each row bubbles up to the row, so one listener covers both.
onAction('call-back', (item) => {
    const contactName = item.querySelector('h4').textContent;
    setCurrentContact(contactName);
    historyPanel.classList.add('hidden');
    simulateCall(contactName);
});

simulateCall(getCurrentContact() ?? nameEl.textContent);
