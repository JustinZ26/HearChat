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
    const { contacts } = await dataSource.getAllData();
    const contact = contacts.find((c) => c.name === contactName);
    if (!contact) return;
    document.querySelector('.profile-status').textContent =
        contact.status[0].toUpperCase() + contact.status.slice(1);
    document.querySelector('.contact-profile .profile-avatar img').src = contact.avatar;
}

showContactDetails().catch(console.error);
