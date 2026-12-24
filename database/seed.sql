-- Sample data. Keep it in step with frontend/js/data/mock-data.js.
SET NAMES utf8mb4;

INSERT INTO users (id, name, avatar, status) VALUES
    (1, 'Jhansen', 'assets/icon-dummy.png', 'online');

INSERT INTO contacts (id, name, avatar, status, last_message, time, unread) VALUES
    (1, 'Erlangga', 'assets/icon-dummy.png', 'online', 'Let me think about it.', '5:57 PM', 3),
    (2, 'JingkoisReal', 'assets/icon-dummy.png', 'offline', 'I''ll be there in 10 minutes.', '6:42 PM', 1),
    (3, 'Kelra', 'assets/icon-dummy.png', 'offline', 'hello', '6:07 PM', 0),
    (4, 'JingkoGod', 'assets/icon-dummy.png', 'offline', 'I''ll check and get back to you.', '6:31 PM', 0);

INSERT INTO messages (contact_id, sender, text, time) VALUES
    (1, 'them', 'Hey, how''s it going?', '10:30 AM'),
    (1, 'me', 'Hi Erlangga! I''m doing well…', '10:32 AM'),
    (2, 'them', 'Hey, how''s it going?', '10:30 AM'),
    (2, 'me', 'Hi JingkoisReal! I''m doing well…', '10:32 AM'),
    (3, 'them', 'Hey, how''s it going?', '10:30 AM'),
    (3, 'me', 'Hi Kelra! I''m doing well…', '10:32 AM'),
    (4, 'them', 'Hey, how''s it going?', '10:30 AM'),
    (4, 'me', 'Hi JingkoGod! I''m doing well…', '10:32 AM'),
    (4, 'me', 'hey how is it going', '6:31 PM'),
    (4, 'them', 'I''ll check and get back to you.', '6:31 PM');
