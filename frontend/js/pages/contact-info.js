import { dataSource } from '../data/index.js';
import { getCurrentContact, setCurrentContact } from '../shared/current-contact.js';
import { onAction } from '../shared/dom.js';

const nameEl = document.querySelector('.profile-name');
const contactName = getCurrentContact() ?? nameEl.textContent;

nameEl.textContent = contactName;
document.querySelector('.block span').textContent = `Block ${contactName}`;
document.querySelector('.report span').textContent = `Report ${contactName}`;

function goTo(page) {
    setCurrentContact(contactName);
    window.location.href = page;
}

onAction('message', () => goTo('index.html'));
onAction('call', () => goTo('call.html'));
onAction('video-call', () => goTo('video-call.html'));
onAction('open-media', () => alert('Opening media item'));
onAction('more-media', () => alert('Opening all media, links and docs'));
onAction('placeholder', (button) => {
    alert(`${button.querySelector('span').textContent} action clicked`);
});
onAction('mute', (button) => {
    alert(`Notifications ${button.classList.toggle('active') ? 'muted' : 'unmuted'}`);
});

async function showContactDetails() {
    const people = await dataSource.getPeople();
    const person = people.find((p) => p.username === contactName);
    if (!person) return;
    document.querySelector('.profile-status').textContent = person.online ? 'Online' : 'Offline';
}

showContactDetails().catch(console.error);
