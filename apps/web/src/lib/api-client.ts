import type { ClientDetail, ClientSummary, MeProfile } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const WAKE_TIMEOUT_MS = 45000;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function fetchWithWake(
  path: string,
  token: string,
  options: RequestInit = {},
  retried = false,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WAKE_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers as Record<string, string>),
      },
    });

    if (!retried && (response.status === 502 || response.status === 503)) {
      await new Promise((r) => setTimeout(r, 3000));
      return fetchWithWake(path, token, options, true);
    }

    return response;
  } finally {
    clearTimeout(timeout);
  }
}

async function apiRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetchWithWake(path, token, options);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError(
        "Server is waking up. Please try again in a moment.",
        503,
      );
    }
    throw new ApiError("Cannot reach API. Is the backend running?", 0);
  }

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const body = await response.json();
      detail = body.detail || detail;
    } catch {
      /* ignore */
    }
    throw new ApiError(
      typeof detail === "string" ? detail : JSON.stringify(detail),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  getMe: (token: string) => apiRequest<MeProfile>("/me", token),

  updateMe: (token: string, display_name: string) =>
    apiRequest<MeProfile>("/me", token, {
      method: "PATCH",
      body: JSON.stringify({ display_name }),
    }),

  listClients: (token: string) =>
    apiRequest<ClientSummary[]>("/clients", token),

  createClient: (
    token: string,
    data: { name: string; industry?: string; notes?: string },
  ) =>
    apiRequest<ClientSummary>("/clients", token, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getClient: (token: string, id: string) =>
    apiRequest<ClientDetail>(`/clients/${id}`, token),

  addSample: (
    token: string,
    clientId: string,
    data: { title?: string; content: string },
  ) =>
    apiRequest(`/clients/${clientId}/samples`, token, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteSample: (token: string, clientId: string, sampleId: string) =>
    apiRequest<void>(`/clients/${clientId}/samples/${sampleId}`, token, {
      method: "DELETE",
    }),

  analyze: (token: string, clientId: string) =>
    apiRequest<{ voice_profile: { profile_json: unknown; analyzed_at: string } }>(
      `/clients/${clientId}/analyze`,
      token,
      { method: "POST" },
    ),

  rewrite: (token: string, clientId: string, input_text: string) =>
    apiRequest<{ output_text: string; history_id: string }>("/rewrite", token, {
      method: "POST",
      body: JSON.stringify({ client_id: clientId, input_text }),
    }),

  health: async () => {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
    return res.ok;
  },
};

export const ACTIVE_CLIENT_KEY = "draftrex_active_client_id";
