import { onAction } from '../shared/dom.js';

onAction('open-setting', (item) => {
    alert(`Navigating to ${item.querySelector('h4').textContent} settings...`);
});
onAction('edit-profile', () => alert('Edit profile clicked'));
onAction('logout', () => {
    if (!confirm('Are you sure you want to log out?')) return;
    alert('Logging out...');
    window.location.href = 'index.html';
});
