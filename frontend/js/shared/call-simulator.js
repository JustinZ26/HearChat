import { formatDuration } from './time.js';

const CONNECT_DELAY_MS = 2000;

/** Fakes a call: "Calling...", then "Connected" with an optional running timer. */
export function createCallSimulator({ nameEl, statusEl, durationEl }) {
    let connectTimeout;
    let timer;

    return function startCall(contactName) {
        clearTimeout(connectTimeout);
        clearInterval(timer);

        nameEl.textContent = contactName;
        statusEl.textContent = 'Calling...';
        if (durationEl) durationEl.textContent = formatDuration(0);

        connectTimeout = setTimeout(() => {
            statusEl.textContent = 'Connected';
            if (!durationEl) return;
            let seconds = 0;
            timer = setInterval(() => {
                seconds += 1;
                durationEl.textContent = formatDuration(seconds);
            }, 1000);
        }, CONNECT_DELAY_MS);
    };
}
