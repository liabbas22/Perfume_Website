import { storeRequest } from "./storeApi";
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});
test("authenticated checkout sends the exact key and request body", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ _id: "order" }) });
  await storeRequest("/orders/checkout", {
    token: "customer",
    method: "POST",
    key: "same-key",
    body: { expectedTotal: 100 },
  });
  const [, options] = fetch.mock.calls[0];
  expect(options.headers.Authorization).toBe("Bearer customer");
  expect(options.headers["Idempotency-Key"]).toBe("same-key");
  expect(JSON.parse(options.body)).toEqual({ expectedTotal: 100 });
});
test("expired customer tokens dispatch an event scoped to the failed token", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Expired" }),
    });
  const listener = jest.fn();
  window.addEventListener("perfume:session-expired", listener);
  try {
    await expect(
      storeRequest("/auth/me", { token: "old-token" }),
    ).rejects.toMatchObject({ status: 401 });
    expect(listener.mock.calls[0][0].detail.token).toBe("old-token");
  } finally {
    window.removeEventListener("perfume:session-expired", listener);
  }
});
test("unreadable successful response is not treated as a confirmed order", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => {
      throw new Error("html");
    },
  });
  await expect(storeRequest("/orders/checkout")).rejects.toThrow(/unreadable/);
});
