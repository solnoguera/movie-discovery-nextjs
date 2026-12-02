import { describe, expect, it } from "vitest";
import { classifyResponse, TmdbUpstreamError } from "./classify";

const thrown = (fn: () => unknown): TmdbUpstreamError => {
  try {
    fn();
  } catch (error) {
    if (error instanceof TmdbUpstreamError) return error;
    throw error;
  }
  throw new Error("expected classifyResponse to throw");
};

describe("classifyResponse (D10): an upstream failure is never returned as data", () => {
  it("200 → data", () => {
    expect(classifyResponse({ kind: "response", status: 200 })).toBe("ok");
  });

  it("404 → not found (a cacheable 404 page)", () => {
    expect(classifyResponse({ kind: "response", status: 404 })).toBe(
      "not_found",
    );
  });

  it.each([500, 503, 429, 401])(
    "%i → throws, so ISR keeps the last good page",
    (status) => {
      const error = thrown(() =>
        classifyResponse({ kind: "response", status }),
      );
      expect(error.status).toBe(status);
      expect(error.reason).toBe("http_error");
    },
  );

  it("network error → throws with reason network_error", () => {
    const error = thrown(() =>
      classifyResponse({
        kind: "network_error",
        cause: new TypeError("fetch failed"),
      }),
    );
    expect(error.status).toBeNull();
    expect(error.reason).toBe("network_error");
  });

  it("timeout → throws with reason timeout (logged apart from other network errors)", () => {
    const cause = new DOMException("The operation timed out.", "TimeoutError");
    expect(
      thrown(() => classifyResponse({ kind: "network_error", cause })).reason,
    ).toBe("timeout");
  });
});
