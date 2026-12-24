async function request(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`${url} failed with status ${res.status}`);
    return res.json();
}

const post = (url, body) =>
    request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

export function createApiSource() {
    return {
        getAllData: () => request('/api/get-all-data'),
        getMessages: (name) => request(`/api/get-messages?name=${encodeURIComponent(name)}`),
        saveMessage: (message) => post('/api/save-message', message),
        markRead: (name) => post('/api/mark-read', { name }),
    };
}
