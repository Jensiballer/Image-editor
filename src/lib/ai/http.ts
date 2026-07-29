import {
  AiProviderError,
  AiProviderTimeoutError,
} from "@/lib/ai/types";

export interface FetchJsonOptions {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs: number;
  providerName: string;
  /** Treat HTTP 202 as success (Replicate Prefer: wait). */
  acceptAccepted?: boolean;
}

export async function fetchJson<T>(options: FetchJsonOptions): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const response = await fetch(options.url, {
      method: options.method ?? "POST",
      headers: {
        Accept: "application/json",
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });

    const text = await response.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text) as unknown;
      } catch {
        json = { raw: text };
      }
    }

    // Replicate "Prefer: wait" may return 202 while still processing.
    const acceptAccepted = options.acceptAccepted === true && response.status === 202;

    if (!response.ok && !acceptAccepted) {
      throw new AiProviderError(
        formatProviderHttpError(options.providerName, response.status, json),
        json,
      );
    }

    return json as T;
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    if (isAbortError(err)) {
      throw new AiProviderTimeoutError(options.providerName, options.timeoutMs);
    }
    throw new AiProviderError(
      `${options.providerName} request failed: ${err instanceof Error ? err.message : "unknown error"}`,
      err,
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function withRetries<T>(
  operation: (attempt: number) => Promise<T>,
  options: {
    maxRetries: number;
    retryDelayMs: number;
    shouldRetry?: (err: unknown, attempt: number) => boolean;
  },
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= options.maxRetries; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      const canRetry =
        attempt < options.maxRetries &&
        (options.shouldRetry ? options.shouldRetry(err, attempt) : isRetryableError(err));

      if (!canRetry) break;
      await sleep(options.retryDelayMs * (attempt + 1));
    }
  }

  throw lastError;
}

export async function downloadBinary(
  url: string,
  options: { timeoutMs: number; providerName: string },
): Promise<Buffer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new AiProviderError(
        `${options.providerName} failed to download generated image (${response.status}).`,
      );
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    if (isAbortError(err)) {
      throw new AiProviderTimeoutError(options.providerName, options.timeoutMs);
    }
    throw new AiProviderError(
      `${options.providerName} could not download the generated image.`,
      err,
    );
  } finally {
    clearTimeout(timer);
  }
}

export function isRetryableError(err: unknown): boolean {
  if (err instanceof AiProviderTimeoutError) return true;
  if (!(err instanceof AiProviderError)) return true;

  const message = err.message.toLowerCase();
  if (message.includes("429") || message.includes("rate")) return true;
  if (message.includes("502") || message.includes("503") || message.includes("504")) {
    return true;
  }
  if (message.includes("timeout") || message.includes("temporar")) return true;
  return false;
}

function formatProviderHttpError(
  providerName: string,
  status: number,
  body: unknown,
): string {
  const detail = extractErrorDetail(body);
  return `${providerName} API error (${status})${detail ? `: ${detail}` : ""}`;
}

function extractErrorDetail(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;

  if (typeof record.detail === "string") return record.detail;
  if (typeof record.error === "string") return record.error;
  if (typeof record.message === "string") return record.message;
  if (record.error && typeof record.error === "object") {
    const nested = record.error as Record<string, unknown>;
    if (typeof nested.message === "string") return nested.message;
  }
  if (typeof record.raw === "string") return record.raw.slice(0, 240);
  return null;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof Error && err.name === "AbortError") ||
    (typeof err === "object" &&
      err !== null &&
      "name" in err &&
      (err as { name: string }).name === "AbortError")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
