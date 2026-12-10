export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

export type Account = {
  id: string;
  name: string;
  email: string;
  username: string;
  accountType: "buyer" | "creator";
  bio: string;
  avatarUrl: string;
  verified: boolean;
  createdAt: string;
};

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("ghoust_token");
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Something went wrong. Please try again.");
  return payload as T;
}
