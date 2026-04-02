import { setAuthTokenGetter } from "@workspace/api-client-react";

export const TOKEN_KEY = "auth_token";

export function setupAuth() {
  setAuthTokenGetter(() => {
    return localStorage.getItem(TOKEN_KEY);
  });
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
