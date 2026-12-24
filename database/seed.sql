-- Sample users. They do not answer; sign in as one to test.
-- Keep the names in step with frontend/js/data/mock-data.js.
SET NAMES utf8mb4;

INSERT INTO users (id, username, created_at) VALUES
    (1, 'Erlangga', UTC_TIMESTAMP(3)),
    (2, 'JingkoisReal', UTC_TIMESTAMP(3)),
    (3, 'Kelra', UTC_TIMESTAMP(3)),
    (4, 'JingkoGod', UTC_TIMESTAMP(3));

INSERT INTO messages (sender_id, recipient_id, text, sent_at, read_at) VALUES
    (1, 3, 'Hey, how''s it going?', UTC_TIMESTAMP(3) - INTERVAL 60 MINUTE, UTC_TIMESTAMP(3)),
    (3, 1, 'Hi Erlangga! I''m doing well…', UTC_TIMESTAMP(3) - INTERVAL 58 MINUTE, UTC_TIMESTAMP(3)),
    (1, 3, 'Let me think about it.', UTC_TIMESTAMP(3) - INTERVAL 30 MINUTE, NULL),
    (2, 3, 'I''ll be there in 10 minutes.', UTC_TIMESTAMP(3) - INTERVAL 10 MINUTE, NULL);
