import { describe, it, expect, vi, beforeEach } from "vitest"

// ---------------------------------------------------------------------------
// Helpers to stub global fetch for upstashCheck tests
// ---------------------------------------------------------------------------

function makeFetchStub(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

beforeEach(() => {
  vi.unstubAllGlobals()
  // Reset module between tests so the in-memory store starts fresh
  vi.resetModules()
})

// ---------------------------------------------------------------------------
// upstashCheck: Upstash /pipeline returns a BARE ARRAY (the real shape)
// ---------------------------------------------------------------------------

describe("checkRateLimit — Upstash bare-array response", () => {
  it("allows request when INCR returns 1 (first hit in window)", async () => {
    // Real Upstash /pipeline response shape: [{result:1},{result:1}]
    vi.stubGlobal("fetch", makeFetchStub([{ result: 1 }, { result: 1 }]))
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    const allowed = await checkRateLimit("test:array-1", 10, 60)
    expect(allowed).toBe(true)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  it("blocks request when INCR returns a count exceeding the limit", async () => {
    vi.stubGlobal("fetch", makeFetchStub([{ result: 11 }, { result: 0 }]))
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    const allowed = await checkRateLimit("test:array-2", 10, 60)
    expect(allowed).toBe(false)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  it("allows request at exactly the limit boundary", async () => {
    vi.stubGlobal("fetch", makeFetchStub([{ result: 10 }, { result: 0 }]))
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    const allowed = await checkRateLimit("test:array-3", 10, 60)
    expect(allowed).toBe(true)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })
})

// ---------------------------------------------------------------------------
// upstashCheck: legacy wrapped shape still works (forward-compat)
// ---------------------------------------------------------------------------

describe("checkRateLimit — Upstash wrapped response (legacy shape)", () => {
  it("parses {result:[{result:1},...]} shape correctly", async () => {
    vi.stubGlobal(
      "fetch",
      makeFetchStub({ result: [{ result: 1 }, { result: 1 }] })
    )
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    const allowed = await checkRateLimit("test:wrapped", 10, 60)
    expect(allowed).toBe(true)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })
})

// ---------------------------------------------------------------------------
// upstashCheck: failure modes fall back to in-memory
// ---------------------------------------------------------------------------

describe("checkRateLimit — Upstash failure falls back to in-memory", () => {
  it("falls back when Upstash returns non-OK status", async () => {
    vi.stubGlobal("fetch", makeFetchStub({}, 500))
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    // In-memory allows the first request
    const allowed = await checkRateLimit("test:fallback", 10, 60)
    expect(allowed).toBe(true)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  it("falls back when Upstash returns an unparseable response", async () => {
    vi.stubGlobal("fetch", makeFetchStub({ unexpected: "shape" }))
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io"
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token"

    const { checkRateLimit } = await import("../lib/rate-limit")
    const allowed = await checkRateLimit("test:fallback2", 10, 60)
    expect(allowed).toBe(true)

    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })
})

// ---------------------------------------------------------------------------
// In-memory limiter (no Upstash env vars)
// ---------------------------------------------------------------------------

describe("checkRateLimit — in-memory limiter", () => {
  it("enforces the limit across multiple calls", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN

    const { checkRateLimit } = await import("../lib/rate-limit")
    const key = `mem-test-${Date.now()}`
    const limit = 3

    expect(await checkRateLimit(key, limit, 60)).toBe(true)
    expect(await checkRateLimit(key, limit, 60)).toBe(true)
    expect(await checkRateLimit(key, limit, 60)).toBe(true)
    expect(await checkRateLimit(key, limit, 60)).toBe(false)
  })
})
