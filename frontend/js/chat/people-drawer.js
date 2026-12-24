/** The people list is always visible on desktop and slides open on phones. */
export function setupPeopleDrawer() {
    const sidebar = document.querySelector('.sidebar');
    const main = document.querySelector('.chat-main');
    const toggle = document.querySelector('.chats-toggle');
    const phone = window.matchMedia('(max-width: 768px)'); // same as responsive.css

    const isOpen = () => sidebar.classList.contains('show-contacts');

    function setOpen(open) {
        sidebar.classList.toggle('show-contacts', open);
        toggle.setAttribute('aria-expanded', String(open));
        main.inert = open; // the open list covers the chat
    }

    function open() {
        if (phone.matches) setOpen(true);
    }

    function close({ returnFocus = false } = {}) {
        if (!isOpen()) return;
        setOpen(false);
        if (returnFocus) toggle.focus();
    }

    const toggleOpen = () => (isOpen() ? close() : open());
    toggle.addEventListener('click', toggleOpen);
    document.querySelector('.logo').addEventListener('click', toggleOpen);
    phone.addEventListener('change', () => close());

    return { open, close };
}
