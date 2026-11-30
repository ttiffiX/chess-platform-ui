const BACKEND_BASE_URL = import.meta.env.DEV
    ? 'http://localhost:8080'
    : window.location.origin;

export const API_BASE_URL = `${BACKEND_BASE_URL}/api`;

export const OAUTH2_GOOGLE_AUTH_URL =
    `${BACKEND_BASE_URL}/oauth2/authorization/google`;

export const WS_BASE_URL = `${BACKEND_BASE_URL}/ws-chess`;