import { DATA_SOURCE } from '../config.js';
import { createApiSource } from './api-source.js';
import { createMockSource } from './mock-source.js';

/**
 * The only way the UI reads or writes chat data. Both sources implement:
 *   getAllData()                        -> { user, contacts }
 *   getMessages(contactName)            -> [{ from: 'me' | 'them', text, time }]
 *   saveMessage({ to, from, text, time })
 *   markRead(contactName)
 */
export const dataSource =
    DATA_SOURCE === 'mock' ? createMockSource(window.sessionStorage) : createApiSource();
