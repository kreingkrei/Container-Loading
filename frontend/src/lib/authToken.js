// Singleton token store — breaks the circular dep between client.js ↔ authStore.js
let _token = null;
export const getAuthToken = () => _token;
export const setAuthToken = (t) => { _token = t; };
