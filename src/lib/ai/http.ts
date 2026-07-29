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
  options: {
    timeoutMs: number;
    providerName: string;
    headers?: Record<string, string>;
    retries?: number;
    retryDelayMs?: number;
  },
): Promise<Buffer> {
  const retries = options.retries ?? 0;
  const retryDelayMs = options.retryDelayMs ?? 750;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "image/*,application/octet-stream,*/*",
          "User-Agent": "SmartImageResizer/1.0 (+https://localhost)",
          ...options.headers,
        },
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        const error = new AiProviderError(
          `${options.providerName} failed to download generated image (${response.status})${
            detail ? `: ${detail.slice(0, 180)}` : ""
          }.`,
        );
        const retryable =
          response.status === 403 ||
          response.status === 404 ||
          response.status === 425 ||
          response.status === 429 ||
          response.status >= 500;
        if (retryable && attempt < retries) {
          lastError = error;
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        throw error;
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.byteLength < 32) {
        throw new AiProviderError(
          `${options.providerName} downloaded an empty or invalid image payload.`,
        );
      }
      return buffer;
    } catch (err) {
      if (err instanceof AiProviderError) {
        lastError = err;
        if (attempt < retries && isRetryableError(err)) {
          await sleep(retryDelayMs * (attempt + 1));
          continue;
        }
        throw err;
      }
      if (isAbortError(err)) {
        throw new AiProviderTimeoutError(options.providerName, options.timeoutMs);
      }
      lastError = err;
      if (attempt < retries) {
        await sleep(retryDelayMs * (attempt + 1));
        continue;
      }
      throw new AiProviderError(
        `${options.providerName} could not download the generated image.`,
        err,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new AiProviderError(
        `${options.providerName} could not download the generated image.`,
        lastError,
      );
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
  if (message.includes("403") || message.includes("file not allowed")) return true;
  if (message.includes("download")) return true;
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
