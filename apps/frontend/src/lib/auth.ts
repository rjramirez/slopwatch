export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('slopwatch_token');
}

export function setToken(token: string): void {
  localStorage.setItem('slopwatch_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('slopwatch_token');
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
