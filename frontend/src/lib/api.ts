const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function getApiUrl(path: string) {
  if (!API_BASE_URL) {
    throw new Error("Missing VITE_API_BASE_URL");
  }

  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
