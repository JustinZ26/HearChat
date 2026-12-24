// Contacts are not real people yet: each sent message gets a canned answer.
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
