// Pure functions about names: no browser APIs, so all of it is covered by tests.

/** Returns { username } when the typed name is valid, otherwise { error } to show and speak. */
export function checkUsername(input) {
    const username = input.trim();
    if (!username) return { error: 'Please type a username.' };
    if (username.length < 2) return { error: 'The username needs at least 2 characters.' };
    if (username.length > 20) return { error: 'The username can have at most 20 characters.' };
    if (!/^[A-Za-z0-9_]+$/.test(username)) {
        return { error: 'Use only letters, numbers and underscores, without spaces.' };
    }
    return { username };
}

/** Drops what people cannot hear or may type differently: case, spaces and underscores. */
export const normalizeName = (name) => name.toLowerCase().replace(/[\s_]/g, '');

export function filterPeople(people, query) {
    const wanted = normalizeName(query);
    return people.filter(({ username }) => normalizeName(username).includes(wanted));
}
