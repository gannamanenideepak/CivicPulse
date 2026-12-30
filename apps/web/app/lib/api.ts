export type User = {
  id: string;
  email: string;
  role: "citizen" | "admin";
  preferred_language: "en" | "te";
};

export function apiUrl(path: string): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  const base = configured || `http://${window.location.hostname}:8000`;
  return `${base.replace(/\/$/, "")}${path}`;
}

export function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    cache: "no-store",
  });
}
