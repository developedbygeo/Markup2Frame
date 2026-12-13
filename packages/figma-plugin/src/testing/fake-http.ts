import type { HttpFetch } from "../types/index.ts";

export interface RecordedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
}

export interface FakeHttp {
  fetch: HttpFetch;
  requests: RecordedRequest[];
}

type Responder = (request: RecordedRequest) => Response | Error;

export function fakeHttp(respond: Responder): FakeHttp {
  const requests: RecordedRequest[] = [];

  return {
    requests,
    fetch: (url, init) => {
      const request: RecordedRequest = {
        url,
        method: init?.method ?? "GET",
        headers: { ...(init?.headers as Record<string, string> | undefined) },
        body: typeof init?.body === "string" ? init.body : null,
      };
      requests.push(request);

      const outcome = respond(request);
      return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
    },
  };
}

export function jsonResponse(body: unknown, etag?: string): Response {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (etag !== undefined) {
    headers.set("ETag", etag);
  }
  return new Response(JSON.stringify(body), { status: 200, headers });
}

export function statusResponse(status: number): Response {
  return new Response(null, { status });
}
