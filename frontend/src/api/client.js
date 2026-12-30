// Single HTTP client wrapper ready for Spring Boot JWT + Optimistic Locking (If-Match)
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';

const TOKEN_KEY = 'civicpulse_token';
let authToken = null;

export function loadToken() {
  try {
    authToken = authToken || localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  } catch {
    // storage blocked
  }
  return authToken;
}

export function setAuthToken(token, remember = true) {
  authToken = token;
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    // storage blocked
  }
}

export async function apiRequest(path, { method = 'GET', body, version, headers = {} } = {}) {
  const reqHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (loadToken()) {
    reqHeaders.Authorization = `Bearer ${authToken}`;
  }

  // Optimistic locking header for Spring Boot @Version / ETag validation
  if (version !== undefined && version !== null) {
    reqHeaders['If-Match'] = String(version);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // An expired or revoked token signs the user out.
  if (response.status === 401 && !path.startsWith('/auth/login')) {
    setAuthToken(null);
    window.dispatchEvent(new Event('civicpulse:unauthorised'));
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const err = new Error(payload.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  // Spring may answer 200/201 with an empty body.
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
