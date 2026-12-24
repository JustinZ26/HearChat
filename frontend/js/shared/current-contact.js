// Remembers the open conversation while moving between pages.
const KEY = 'currentContact';

export const getCurrentContact = () => sessionStorage.getItem(KEY);
export const setCurrentContact = (name) => sessionStorage.setItem(KEY, name);
