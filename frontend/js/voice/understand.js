// Turns a spoken phrase into an intent. Pure text rules, so all of it is covered by tests.

/** Each rule is [pattern, intent name, names for the captured parts]. The first match wins. */
const RULES = [
    [/^(?:yes|yeah|yep|send|send it|okay|ok)$/, 'confirm'],
    [
        /^(?:help(?: me)?|what can i (?:say|do)|what are (?:the|my) (?:commands|options)|commands|options)$/,
        'help',
    ],
    [/^(?:stop listening|go to sleep|sleep|turn off|goodbye|bye)$/, 'stopListening'],
    [/^start listening$/, 'startListening'],
    [
        /^(?:repeat(?: that| it)?|again|what|pardon|come again|(?:say|read) (?:that|it) again)$/,
        'repeat',
    ],
    [
        /^(?:unsend(?: it| that)?|take (?:it|that|this|the message|my message) back|take back.*|delete (?:that|it|(?:my |the )?(?:last )?message))$/,
        'takeBack',
    ],
    [/^(?:undo(?: that| it)?|bring it back|put it back)$/, 'undo'],
    [/^(?:(?:log|sign) ?(?:me )?(?:out|off)|change (?:my )?(?:name|user))$/, 'logOut'],
    [
        /^(?:(?:talk|speak|read|go|be|a bit|a little|much)\s+)*(?:faster|quicker)$|^speed up$/,
        'faster',
    ],
    [/^(?:(?:talk|speak|read|go|be|a bit|a little|much)\s+)*slower$|^slow down$/, 'slower'],
    [/^(?:(?:voice|set|the)\s+)*speed (?:to )?(\w+)$/, 'speed', ['level']],
    [
        /^(?:(?:speak|talk|be|a bit|a little)\s+)*louder$|^(?:speak up|volume up|turn (?:it|the volume|the voice) up|(?:increase|raise) the volume)$/,
        'louder',
    ],
    [
        /^(?:(?:speak|talk|be|a bit|a little)\s+)*(?:quieter|softer)$|^(?:volume down|turn (?:it|the volume|the voice) down|(?:decrease|lower) the volume)$/,
        'quieter',
    ],
    [/^(?:mute|be quiet|screen reader(?: mode)?|voice off|stop talking)$/, 'mute'],
    [/^(?:unmute|voice on|talk to me|speak out loud)$/, 'unmute'],
    [
        /^(?:(?:make|the|my|it|text|letters)\s+)*(?:bigger|larger)(?: text| font| letters)?$/,
        'biggerText',
    ],
    [/^(?:(?:make|the|my|it|text|letters)\s+)*smaller(?: text| font| letters)?$/, 'smallerText'],
    [/^turn off dark mode$/, 'lightMode'],
    [
        /^(?:(?:turn on|switch to|change to|use|go|make it)\s+)?dark(?: mode| theme| colou?rs)?$/,
        'darkMode',
    ],
    [
        /^(?:(?:turn on|switch to|change to|use|go|make it)\s+)?light(?: mode| theme| colou?rs)?$/,
        'lightMode',
    ],
    [/^(?:(?:open|go to|change|show)\s+)?(?:my |the )?settings$/, 'settings'],
    [/^who.*\b(?:online|here|around)\b.*$/, 'whoIsOnline'],
    [/^is (.+?) (?:online|here|there|around)$/, 'isOnline', ['who']],
    [
        /^(?:who|where am i|who am i (?:talking|chatting) (?:to|with)|who is this|who is this chat with)$/,
        'where',
    ],
    [
        /^(?:what'?s new|what is new|unread|anything new|any news|(?:(?:do i have|have i got|are there|any|some)\s+)+(?:new |unread )?messages|(?:new|unread) messages|who (?:wrote|texted|messaged)(?: to)?(?: me)?)$/,
        'whatsNew',
    ],
    [
        /^(?:go |take me )?back(?: to .*)?$|^(?:go to |show |show me )?(?:my |the )?(?:home|chats|chat list|list|people|contacts)$|^go home$|^close(?: settings)?$/,
        'back',
    ],
    [/^(?:older|more|earlier|read (?:more|older)|keep going)$/, 'older'],
    [/^what (?:did|has) (.+?) (?:say|said|write|written|send|sent)$/, 'read', ['who']],
    [/^(?:read|play|hear|listen to|check|messages)\b\s*(.*)$/, 'read', ['who']],
    [/^send a reply$/, 'reply'],
    [
        /^(?:reply|answer|respond|(?:write|text|message) back|say|dictate)\b\s*(?:(?:to |with )?(?:(?:him|her|them|back)\b)?)\s*(.*)$/,
        'reply',
        ['body'],
    ],
    [/^let (.+?) know\b\s*(.*)$/, 'send', ['who', 'body']],
    [
        /^(?:send|write|text|tell|ask|message|new)\b\s*(?:(?:a|new|the)\s+)*(?:(?:message|text)\b)?\s*(?:to )?(.*)$/,
        'send',
        ['who'],
    ],
    [/^(?:video ?)?call\b.*$/, 'call'],
    [
        /^(?:open|show(?: me)?|go to|chat with|talk to|navigate(?: to)?|switch to|find|search(?: for)?)\b\s*(?:the |my )?(?:chat |conversation )?(?:with )?(.*)$/,
        'open',
        ['who'],
    ],
    [/^(?:no|cancel|never ?mind|stop|thanks|thank you)$/, 'nothing'],
];

const POLITE_START =
    /^(?:(?:um|uh|so|please|can you|could you|would you|will you|can i|i want to|i'd like to|i would like to|i need to|let me)\s+)+/i;
const POLITE_END = / (?:please|thanks|right now)$/i;
// The end of these belongs to the message, so nothing may be cut from it.
const CARRIES_TEXT =
    /^(?:reply|answer|respond|say|dictate|send|write|text|tell|ask|let|message)\b/i;

const clean = (phrase) => {
    const text = phrase
        .trim()
        .replace(/[.?!]+$/, '')
        .replace(/’/g, "'")
        .replace(POLITE_START, '');
    return CARRIES_TEXT.test(text) ? text : text.replace(POLITE_END, '');
};

/**
 * Returns { name, ...parts }, or null when no rule matches. Parts keep the speaker's
 * capitals. In "send", `who` may still hold the message: only the names tell them apart.
 */
export function understand(phrase) {
    const text = clean(phrase);
    for (const [pattern, name, parts = []] of RULES) {
        const match = text.match(new RegExp(pattern, 'i'));
        if (!match) continue;
        const intent = { name };
        parts.forEach((part, i) => (intent[part] = (match[i + 1] ?? '').trim()));
        return intent;
    }
    return null;
}

/** Splits "last three messages from Kelra" into { count: 3, who: 'Kelra' }. */
export function parseRead(text, parseNumber) {
    const who = text
        .replace(/'s\b/gi, '')
        .replace(/\b(?:my|the|new|unread|messages?|from|with|last|latest|them|it|all)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const count = parseNumber(who);
    if (count) return { count, who: '' };
    return { count: !who && /\b(?:last|latest)\b/i.test(text) ? 1 : 0, who };
}

const words = (text) =>
    text
        .toLowerCase()
        .replace(/[^a-z ]/g, '')
        .trim();

/** Only a complete, plain yes counts: "ok wait" or "yes but" must never send a message. */
export const isYes = (text) =>
    /^(?:yes|yeah|yep|yup|sure|ok|okay|correct|right|thats right|send|send it|do it|go ahead)(?: please| send it| send| thats right)?$/.test(
        words(text),
    );

export const isNo = (text) =>
    /^(?:no|nope|cancel|stop|never ?mind|discard|delete|dont)\b/.test(words(text)) &&
    !wantsChange(text);

export const wantsChange = (text) =>
    /\bchange\b|^(?:again|redo|start over|edit)\b/.test(words(text));

/** Calling HearChat wakes it up while it waits. Returns the words after the call, or null. */
export function afterWakeWord(phrase) {
    const match = phrase
        .trim()
        .match(
            /^(?:(?:hey|hi|ok|okay)[ ,]+(?:hear ?|here )?(?:chat|chad)|hear ?chat|here chat)\b[ ,.]*(.*)$/i,
        );
    return match ? match[1] : null;
}

/** First letter in capitals, as if it had been typed. */
export const tidy = (text) => {
    const trimmed = text.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

// Words that hint at an intent, for phrases no rule matches: [pattern, intent, description].
const HINTS = [
    [/mistake|wrong|oops|regret|didn't mean/, 'takeBack', 'take your last message back'],
    [/loud|noisy/, 'quieter', 'make my voice quieter'],
    [/can't hear|cannot hear|too quiet/, 'louder', 'make my voice louder'],
    [/too fast|follow you/, 'slower', 'make me speak slower'],
    [/too slow|hurry/, 'faster', 'make me speak faster'],
    [/bright|night|dark|eyes/, 'darkMode', 'use dark colours'],
    [/tiny|small|font|can't see|letters/, 'biggerText', 'make the text bigger'],
    [/shut|silence|microphone|enough|stop|turn off/, 'stopListening', 'stop listening'],
    [
        /leave|exit|contact|friend|everyone|everybody|chats|conversations|close/,
        'back',
        'go to your chats',
    ],
    [/reply|respond|response|answer|write|type/, 'reply', 'write a reply'],
    [/last|said|before|previous|history/, 'readLast', 'hear the last message'],
    [/message|news|notif|text|mail|anyone|inbox|catch/, 'whatsNew', 'hear what is new'],
    [/account|log|sign/, 'logOut', 'log out'],
    [/option|setting|prefer/, 'settings', 'open settings'],
];
const MAX_GUESSES = 3;

/** Best guesses for an unclear phrase: [{ intent, description }]. `named` is a username. */
export function guess(phrase, named) {
    if (named) {
        return [
            { intent: { name: 'open', who: named }, description: `open the chat with ${named}` },
            { intent: { name: 'send', who: named }, description: `send ${named} a message` },
        ];
    }
    const text = phrase.toLowerCase().replace(/’/g, "'");
    return HINTS.filter(([pattern]) => pattern.test(text))
        .slice(0, MAX_GUESSES)
        .map(([, name, description]) => ({ intent: { name }, description }));
}
