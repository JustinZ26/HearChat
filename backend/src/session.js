import { createHash, randomBytes } from 'node:crypto';

const COOKIE = 'hearchat_session';
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
// Add `secure: true` when hosting over HTTPS.
const COOKIE_OPTIONS = { httpOnly: true, sameSite: 'lax', path: '/' };

const hash = (token) => createHash('sha256').update(token).digest('hex');

function readToken(req) {
    const cookies = (req.headers.cookie ?? '').split(';').map((part) => part.trim());
    const found = cookies.find((part) => part.startsWith(`${COOKIE}=`));
    return found?.slice(COOKIE.length + 1) || null;
}

/** Middleware: sets `req.user` and `req.sessionId`, or leaves them unset when signed out. */
export function identifyUser(store) {
    return async (req, res, next) => {
        const token = readToken(req);
        if (token) {
            const sessionId = hash(token);
            const user = await store.findSessionUser(sessionId);
            if (user) Object.assign(req, { user, sessionId });
        }
        next();
    };
}

/** Middleware: answers 401 unless someone is signed in. */
export function requireUser(req, res, next) {
    if (req.user) next();
    else res.status(401).json({ error: 'Not signed in' });
}

export async function startSession(store, res, user) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + LIFETIME_MS);
    await store.createSession({ tokenHash: hash(token), userId: user.id, expiresAt });
    res.cookie(COOKIE, token, { ...COOKIE_OPTIONS, maxAge: LIFETIME_MS });
}

/** Ends the request's session and cuts off the live events of every tab using it. */
export async function endSession(store, live, req, res) {
    if (req.sessionId) {
        await store.deleteSession(req.sessionId);
        live.closeSession(req.sessionId);
    }
    res.clearCookie(COOKIE, COOKIE_OPTIONS);
}
