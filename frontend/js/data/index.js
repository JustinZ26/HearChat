import { DATA_SOURCE } from '../config.js';
import { createApiSource } from './api-source.js';
import { createMockSource } from './mock-source.js';

/**
 * The only way the UI reads or writes chat data. Both sources implement:
 *   getSession()                      -> { username } or null when signed out
 *   login(username)                   -> { username }
 *   logout()
 *   getPeople()                       -> [{ username, online, unread, lastMessage }], in order
 *   getMessages(username, { before }) -> up to 50 messages, oldest first
 *   sendMessage(to, text)             -> message
 *   deleteMessage(id)                 your own message, for both people
 *   markRead(username, upTo)          up to and including that message id
 *   subscribe({ onMessage, onRemoved, onRead, onPresence, onReconnect, onDisconnect })
 *                                     -> unsubscribe
 *
 * A message is { id, from, to, text, sentAt }. onRemoved gets { id }. onReconnect also runs on the first connection.
 * An error with `status` 401 means the session has ended.
 */
export const dataSource =
    DATA_SOURCE === 'mock' ? createMockSource(window.sessionStorage) : createApiSource();
