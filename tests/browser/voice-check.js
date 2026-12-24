/**
 * Uses the whole app by voice, in a real browser, without a microphone.
 *
 * 1. Run `npm run demo` and open it. Its data resets, so never use the full app for this.
 * 2. Paste this file into the browser's console while the start screen shows.
 *    The result is "n/n passed" or the list of failures. It takes under a minute.
 *
 * It replaces the browser's speech recognition and voice, then feeds phrases to the page.
 * It does not test how well a real voice is understood. Reload the page afterwards.
 */
(async () => {
    const $ = (selector) => document.querySelector(selector);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // ---------------------------------------------------------------- stand-ins
    let microphone = null; // the open one
    let said = [];
    window.SpeechRecognition = class {
        start() {
            microphone = this;
        }
        abort() {
            if (microphone === this) microphone = null;
        }
    };
    speechSynthesis.getVoices = () => [{ name: 'Stand-in' }];
    speechSynthesis.cancel = () => {};
    speechSynthesis.speak = (utterance) => {
        said.push(utterance.text);
        setTimeout(() => utterance.onend(), 0);
    };

    /** Waits until HearChat listens again, and returns what it said. */
    async function untilListening() {
        for (let i = 0; i < 200; i += 1) {
            await wait(10);
            if (microphone) return said.join('');
        }
        throw new Error(`HearChat stopped listening after: ${said.join('')}`);
    }
    function phrase(text) {
        const heardBy = microphone;
        microphone = null;
        said = [];
        heardBy.onresult({ results: [Object.assign([{ transcript: text }], { isFinal: true })] });
    }
    async function hear(text) {
        phrase(text);
        return untilListening();
    }
    async function silence() {
        const heardBy = microphone;
        microphone = null;
        said = [];
        heardBy.onend();
        await wait(300);
        return untilListening();
    }

    // ---------------------------------------------------------------- checks
    const failures = [];
    let count = 0;
    function check(name, passed, detail = '') {
        count += 1;
        if (!passed) failures.push(`${name}: ${detail}`);
    }
    async function expectAnswer(text, pattern) {
        const answer = await hear(text);
        check(`"${text}"`, pattern.test(answer), answer);
    }
    const openChat = () =>
        $('.app').dataset.view === 'chat' && $('.join').hidden ? $('.chat-name').textContent : null;
    const lastMessage = () => [...document.querySelectorAll('.bubble span')].at(-1)?.textContent;
    const status = () => $('.voice-status').textContent;

    if (!$('.join') || $('.cover').hidden || $('.join').hidden) {
        sessionStorage.clear();
        return 'Demo data cleared. Reload the page and paste this again.';
    }

    // Signing in
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    const welcome = await untilListening();
    check('a key press starts it', /What name/.test(welcome), welcome);
    await expectAnswer('my name is Dana', /D, a, n, a/);
    await hear('no');
    await hear('Dana');
    await expectAnswer('yes', /Hi Dana.*new message/);

    // Reading
    await expectAnswer('help', /“read”/);
    await expectAnswer('help', /what’s new/);
    await hear('read');
    check('reads the first unread chat', openChat() === 'JingkoisReal', openChat());
    await hear('read');
    check('then the next one', openChat() === 'Erlangga', openChat());
    check('heard messages are read', !$('.count:not([hidden])'));

    // Sending needs a clear yes
    await expectAnswer('tell Kelra drive faster', /To Kelra: “Drive faster”/);
    for (const unsure of ['ok wait', 'yes but change the time later', 'send it tomorrow']) {
        await hear(unsure);
        check(`"${unsure}" does not send`, lastMessage() !== 'Drive faster', lastMessage());
        if (/change/.test(unsure)) await hear('Drive faster');
    }
    await expectAnswer('add please', /Drive faster\. Please/);
    await expectAnswer('no change it', /Say the new message/);
    await hear('see you soon');
    await expectAnswer('yes', /Sent to Kelra/);
    check('the message is shown', lastMessage() === 'See you soon', lastMessage());

    // Undoing
    await expectAnswer('take it back', /Taken back/);
    check('it is gone', lastMessage() !== 'See you soon', lastMessage());
    await expectAnswer('undo', /Sent again/);
    await hear('faster');
    await expectAnswer('undo', /Changed back/);
    check('undo reverses only the latest action', lastMessage() === 'See you soon', lastMessage());
    await hear('reply hello');
    await hear('no');
    await expectAnswer('undo', /“Hello”/);

    // An interrupted question
    $('[data-action="talk"]').click();
    await untilListening();
    await expectAnswer('yes', /“Hello” Send it/);
    check('a late yes does not send by itself', lastMessage() !== 'Hello', lastMessage());
    await expectAnswer('yes', /Sent to Kelra/);
    await expectAnswer('yes', /nothing waiting/);

    // Names
    const misheard = {
        airlangga: 'Erlangga',
        'go to keller': 'Kelra',
        'jing koi is real': 'JingkoisReal',
    };
    for (const [text, name] of Object.entries(misheard)) {
        await hear(text);
        check(`"${text}" opens ${name}`, openChat() === name, openChat());
    }
    await expectAnswer('open jingko', /1, Jingko.*2, Jingko/);
    await hear('two');
    check('a number picks a person', /^Jingko/.test(openChat()), openChat());
    await expectAnswer('answer Erlangga', /say to Erlangga/);
    await hear('cancel');
    await expectAnswer('bring up Kelra', /1, open the chat with Kelra\. 2, send/);
    await hear('one');
    check('a guess can be picked', openChat() === 'Kelra', openChat());
    await expectAnswer('banana', /don’t know that one/);

    // Settings: every button does what its phrase does
    await hear('settings');
    check('settings open', !$('.sheet').hidden);
    for (const button of document.querySelectorAll('.sheet [data-phrase]')) {
        const text = button.dataset.phrase;
        // These leave settings, turn the voice off or are checked elsewhere.
        if (/log out|stop listening|go back|mute/.test(text)) continue;
        const answer = await hear(text);
        check(`the button "${text}" is understood`, !/don’t know/.test(answer), answer);
    }
    await expectAnswer('speed 8', /Speed 8 of 10/);
    await hear('go back');
    check('settings return to the chat', openChat() === 'Kelra', openChat());
    for (const text of ['speed 5', 'smaller text', 'smaller text', 'light mode']) await hear(text);

    // Mouse and keyboard
    const input = $('.compose input');
    input.value = 'Typed';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    $('.compose').requestSubmit();
    await untilListening();
    check('a typed message is sent', lastMessage() === 'Typed' && !input.value, lastMessage());
    $('.bubble').click();
    said = [];
    await untilListening();
    await hear('go back');
    check('going back closes the chat', openChat() === null, openChat());
    await expectAnswer('older', /Open a chat first/);

    // Waiting and stopping. The simulated people answer first.
    await wait(3500);
    await untilListening();
    for (let i = 0; i < 5 && status() !== 'Waiting'; i += 1) await silence();
    check('it waits after silence', status() === 'Waiting', status());
    const ignored = await hear('some talk in the room');
    check('it ignores talk while waiting', ignored === '', ignored);
    await expectAnswer('hey chat who', /You are/);
    await hear('log out');
    await expectAnswer('ok hold on', /still signed in/);
    phrase('stop listening');
    await wait(200);
    check('stopping closes the microphone', !microphone && status() === 'Voice is off', status());

    return [`${count - failures.length}/${count} passed`, ...failures].join('\n');
})();
