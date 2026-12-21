// Keeps the login token in the browser (localStorage), so a page reload keeps the user logged in.
// Limitation: a script injected into the page could read it (XSS). Acceptable for this project.
const KEY = 'movie-app-token';

export const tokenStorage = {
  get(): string | null {
    try { return localStorage.getItem(KEY); } catch { return null; }
  },
  set(token: string): void {
    try { localStorage.setItem(KEY, token); } catch { /* storage not available */ }
  },
  clear(): void {
    try { localStorage.removeItem(KEY); } catch { /* storage not available */ }
  },
};
