import { REQUEST_TIMEOUT_MS } from "@/config/env";
import type { ApiError } from "@/types";

export class ApiClientError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = "ApiClientError";
    this.apiError = apiError;
  }
}

export interface FetchJsonResult<T> {
  data: T;
  latencyMs: number;
  status: number;
}

export async function fetchJson<T>(
  baseUrl: string,
  path: string,
  options?: {
    method?: "GET" | "POST" | "PUT" | "PATCH";
    body?: unknown;
    signal?: AbortSignal;
    timeoutMs?: number;
  }
): Promise<FetchJsonResult<T>> {
  const url = `${baseUrl.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const startedAt = performance.now();

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: options?.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    const nowIso = new Date().toISOString();

    if (!response.ok) {
      let detail = `HTTP ${response.status} ${response.statusText}`.trim();
      try {
        const errPayload = (await response.json()) as { detail?: unknown; message?: unknown };
        if (typeof errPayload?.detail === "string") {
          detail = errPayload.detail;
        } else if (typeof errPayload?.message === "string") {
          detail = errPayload.message;
        }
      } catch {
        // Ignore non-JSON error body
      }

      throw new ApiClientError({
        code: response.status === 404 ? "NOT_FOUND" : "HTTP_ERROR",
        message: detail,
        status: response.status,
        endpoint: path,
        timestamp: nowIso,
      });
    }

    let parsed: T;
    try {
      parsed = (await response.json()) as T;
    } catch {
      throw new ApiClientError({
        code: "INVALID_RESPONSE",
        message: `Invalid JSON returned from ${path}`,
        status: response.status,
        endpoint: path,
        timestamp: nowIso,
      });
    }

    return { data: parsed, latencyMs, status: response.status };
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    const nowIso = new Date().toISOString();
    if (timedOut) {
      throw new ApiClientError({
        code: "TIMEOUT",
        message: `Request to ${path} timed out after ${Math.round(timeoutMs / 1000)}s.`,
        endpoint: path,
        timestamp: nowIso,
      });
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new ApiClientError({
      code: "NETWORK_ERROR",
      message: `Cannot reach backend at ${baseUrl}. Ensure FastAPI is running and CORS allows this origin.`,
      endpoint: path,
      timestamp: nowIso,
    });
  } finally {
    window.clearTimeout(timeoutId);
    if (options?.signal) {
      options.signal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export function toApiError(error: unknown, fallbackEndpoint?: string): ApiError {
  if (error instanceof ApiClientError) {
    return error.apiError;
  }
  return {
    code: "NETWORK_ERROR",
    message: error instanceof Error ? error.message : "Unknown API error",
    endpoint: fallbackEndpoint,
    timestamp: new Date().toISOString(),
  };
}
