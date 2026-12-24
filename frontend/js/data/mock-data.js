// Sample data for the static demo. Keep it in step with database/seed.sql.
const avatar = 'assets/icon-dummy.png';

const opening = (name) => [
    { from: 'them', text: "Hey, how's it going?", time: '10:30 AM' },
    { from: 'me', text: `Hi ${name}! I'm doing well…`, time: '10:32 AM' },
];

export const mockData = {
    user: { id: 1, name: 'Jhansen', avatar, status: 'online' },
    contacts: [
        {
            name: 'Erlangga',
            avatar,
            status: 'online',
            lastMessage: 'Let me think about it.',
            time: '5:57 PM',
            unread: 3,
        },
        {
            name: 'JingkoisReal',
            avatar,
            status: 'offline',
            lastMessage: "I'll be there in 10 minutes.",
            time: '6:42 PM',
            unread: 1,
        },
        {
            name: 'Kelra',
            avatar,
            status: 'offline',
            lastMessage: 'hello',
            time: '6:07 PM',
            unread: 0,
        },
        {
            name: 'JingkoGod',
            avatar,
            status: 'offline',
            lastMessage: "I'll check and get back to you.",
            time: '6:31 PM',
            unread: 0,
        },
    ],
    messages: {
        Erlangga: opening('Erlangga'),
        JingkoisReal: opening('JingkoisReal'),
        Kelra: opening('Kelra'),
        JingkoGod: [
            ...opening('JingkoGod'),
            { from: 'me', text: 'hey how is it going', time: '6:31 PM' },
            { from: 'them', text: "I'll check and get back to you.", time: '6:31 PM' },
        ],
    },
};
