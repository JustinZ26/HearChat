// Sample data for the static demo. Keep the names in step with database/seed.sql.

const REPLIES = [
    'That sounds great!',
    "I'll check and get back to you.",
    'Thanks for letting me know!',
    'Can we discuss this later?',
    'Perfect! Looking forward to it.',
    "I'm not sure about that...",
    'Let me think about it.',
    'Yes, that works for me!',
    'Could you send me more details?',
    "I'll be there in 10 minutes.",
];

export const pickReply = () => REPLIES[Math.floor(Math.random() * REPLIES.length)];

/** Between 2 and 3 seconds. */
export const replyDelay = () => 2000 + Math.random() * 1000;

/** The visitor picks their own name, so messages only say who they are `with` and if `mine`. */
export function createMockData(now = Date.now()) {
    const chats = [
        ['Kelra', false, "Hey, how's it going?", 62, true],
        ['Kelra', true, "Hi Kelra! I'm doing well…", 60, true],
        ['JingkoGod', true, 'hey how is it going', 45, true],
        ['JingkoGod', false, "I'll check and get back to you.", 44, true],
        ['Erlangga', false, "Hey, how's it going?", 32, false],
        ['Erlangga', false, 'Are you free later?', 31, false],
        ['Erlangga', false, 'Let me think about it.', 30, false],
        ['JingkoisReal', false, "I'll be there in 10 minutes.", 10, false],
    ];
    return {
        username: null,
        people: [
            { username: 'Erlangga', online: true },
            { username: 'JingkoisReal', online: false },
            { username: 'Kelra', online: false },
            { username: 'JingkoGod', online: false },
        ],
        messages: chats.map(([person, mine, text, minutesAgo, read], i) => ({
            id: i + 1,
            with: person,
            mine,
            text,
            sentAt: new Date(now - minutesAgo * 60_000).toISOString(),
            read,
        })),
    };
}
