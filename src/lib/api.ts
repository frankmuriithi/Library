/**
 * Django REST API client for the Library of Thoughts.
 * Base URL can be overridden via VITE_API_URL.
 */

const API_BASE =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_URL) ||
  "http://127.0.0.1:8000/api";

const TOKEN_KEY = "library-of-thoughts-access";
const REFRESH_KEY = "library-of-thoughts-refresh";
const USER_KEY = "library-of-thoughts-user";

export type AuthUser = {
  id: string;
  email: string;
  display_name: string;
  isKeeper?: boolean;
};

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setSession(access: string, refresh: string, user: AuthUser) {
  window.localStorage.setItem(TOKEN_KEY, access);
  window.localStorage.setItem(REFRESH_KEY, refresh);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
  window.localStorage.removeItem(USER_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, headers: extraHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extraHeaders as Record<string, string>),
  };
  if (auth) {
    const token = getAccessToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...rest, headers });
  } catch (e) {
    throw new Error(
      `Cannot reach the library API at ${API_BASE}. Start Django: cd backend && python manage.py runserver 8000`,
    );
  }
  if (!res.ok) {
    let detail: string = res.statusText;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (Array.isArray(body.detail)) {
        detail = body.detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(" ");
      } else if (body && typeof body === "object") {
        // DRF field errors: { email: ["..."], password: ["..."] }
        const parts: string[] = [];
        for (const [key, val] of Object.entries(body)) {
          if (key === "detail" || key === "error") continue;
          const msg = Array.isArray(val) ? val.join(" ") : String(val);
          parts.push(`${key}: ${msg}`);
        }
        if (parts.length) detail = parts.join(" · ");
        else detail = body.error ? String(body.error) : JSON.stringify(body);
      }
    } catch {
      /* ignore */
    }
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function apiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health/`);
    return res.ok;
  } catch {
    return false;
  }
}

// Auth
export async function apiRegister(email: string, password: string, displayName: string) {
  return request<{
    user: AuthUser;
    access: string;
    refresh: string;
  }>("/auth/register/", {
    method: "POST",
    body: JSON.stringify({ email, password, display_name: displayName }),
  });
}

export async function apiLogin(email: string, password: string) {
  return request<{
    user: AuthUser;
    access: string;
    refresh: string;
  }>("/auth/login/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function apiMe() {
  return request<AuthUser & { isKeeper: boolean }>("/auth/me/", { auth: true });
}

// Public
export async function apiListScrolls() {
  return request<any[]>("/scrolls/");
}

export async function apiGetScroll(slug: string) {
  return request<any>(`/scrolls/${encodeURIComponent(slug)}/`);
}

export async function apiRecordRead(scrollId: string) {
  return request<{ ok: boolean }>("/scrolls/read/", {
    method: "POST",
    body: JSON.stringify({ scrollId }),
  });
}

export async function apiCheckHeart(scrollId: string, likerKey: string) {
  const q = new URLSearchParams({ scrollId, likerKey });
  return request<{ liked: boolean }>(`/hearts/check/?${q}`);
}

export async function apiLeaveHeart(scrollId: string, likerKey: string) {
  return request<{ liked: boolean; already: boolean }>("/hearts/", {
    method: "POST",
    body: JSON.stringify({ scrollId, likerKey }),
  });
}

export async function apiLeaveSuggestion(topic: string, reason?: string) {
  return request<{ ok: boolean }>("/suggestions/", {
    method: "POST",
    body: JSON.stringify({ topic, reason }),
  });
}

// Desk
export async function apiSubmitScroll(data: { title: string; category: string; content: string }) {
  return request<{ ok: boolean }>("/desk/submit/", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function apiMySubmissions() {
  return request<any[]>("/desk/submissions/", { auth: true });
}

export async function apiKeeperConversation() {
  return request<{ keeperId: string | null; messages: any[] }>("/desk/conversation/", {
    auth: true,
  });
}

export async function apiSendToKeeper(body: string) {
  return request<{ ok: boolean }>("/desk/message/", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ body }),
  });
}

// Keeper
export async function apiKeeperInbox() {
  return request<any[]>("/keeper/inbox/", { auth: true });
}

export async function apiReviewSubmission(data: {
  submissionId: string;
  decision: "approved" | "rejected";
  feedback?: string;
}) {
  return request<{ ok: boolean }>("/keeper/review/", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function apiPublishKeeperScroll(data: {
  title: string;
  category: string;
  content: string;
}) {
  return request<{ ok: boolean; slug: string }>("/keeper/publish/", {
    method: "POST",
    auth: true,
    body: JSON.stringify(data),
  });
}

export async function apiCorrespondence() {
  return request<any[]>("/keeper/correspondence/", { auth: true });
}

export async function apiConversationWith(userId: string) {
  const q = new URLSearchParams({ userId });
  return request<any[]>(`/keeper/conversation/?${q}`, { auth: true });
}

export async function apiSendToWriter(userId: string, body: string) {
  return request<{ ok: boolean }>("/keeper/message/", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ userId, body }),
  });
}

export async function apiSuggestionSlips() {
  return request<any[]>("/keeper/suggestions/", { auth: true });
}

export async function apiLibraryLedger() {
  return request<any[]>("/keeper/ledger/", { auth: true });
}
