import { createCallSimulator } from '../shared/call-simulator.js';
import { getCurrentContact, setCurrentContact } from '../shared/current-contact.js';
import { onAction } from '../shared/dom.js';

const nameEl = document.querySelector('.caller-name');
const simulateCall = createCallSimulator({
    nameEl,
    statusEl: document.querySelector('.call-status'),
    durationEl: document.querySelector('.call-duration'),
});

function call(contactName) {
    setCurrentContact(contactName);
    document.querySelectorAll('.call-btn.active').forEach((b) => b.classList.remove('active'));
    simulateCall(contactName);
}

onAction('speaker', (button) => {
    alert(`Speaker ${button.classList.toggle('active') ? 'on' : 'off'}`);
});
onAction('mute', (button) => {
    alert(`Microphone ${button.classList.toggle('active') ? 'muted' : 'unmuted'}`);
});
onAction('add-call', () => alert('Add participant to call'));
onAction('call-back', (button) => {
    call(button.closest('.call-item').querySelector('h4').textContent);
});
onAction('new-call', () => {
    // Placeholder for a contact picker: call someone at random.
    const contacts = ['Erlangga', 'JingkoisReal', 'Kelra', 'JingkoGod'];
    call(contacts[Math.floor(Math.random() * contacts.length)]);
});

simulateCall(getCurrentContact() ?? nameEl.textContent);
