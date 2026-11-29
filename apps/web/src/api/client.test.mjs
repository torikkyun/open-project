import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { after, before, beforeEach, test } from "node:test";
import { createServer } from "vite";

let server;
let client;
let originalNodeEnv;
const originalFetch = globalThis.fetch;
let calls = [];
let dispatched = [];

before(async () => {
  // import.meta.env.PROD bám NODE_ENV, mà shell CI có thể đặt production;
  // ép development để test đúng nhánh runtime thường.
  originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  client = await server.ssrLoadModule("/src/api/client.ts");
});

after(async () => {
  globalThis.fetch = originalFetch;
  delete globalThis.window;
  await server?.close();
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

beforeEach(() => {
  calls = [];
  dispatched = [];
  globalThis.window = {
    dispatchEvent: (event) => dispatched.push(event.type),
  };
});

// Queues responses for the client; each entry is a Response or a thrower.
function respondWith(...responses) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const next = responses.shift();
    return typeof next === "function" ? next() : next;
  };
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status });

test("url helpers keep the API prefix but drop it for assets", () => {
  assert.equal(
    client.apiUrl("/projects/p"),
    "http://localhost:8000/api/v1/projects/p",
  );
  assert.equal(
    client.assetUrl("/media/avatar.png"),
    "http://localhost:8000/media/avatar.png",
  );
  assert.equal(client.assetUrl("https://cdn/x.png"), "https://cdn/x.png");
});

test("204 returns undefined without reading a body", async () => {
  respondWith(new Response(null, { status: 204 }));
  assert.equal(await client.request("/projects/p/tasks/t"), undefined);
  assert.equal(calls[0].init.credentials, "include");
});

test("API errors keep the server detail and the status", async () => {
  respondWith(
    json({ detail: "Không có quyền" }, 403),
    json(
      { detail: [{ msg: "Tên không hợp lệ" }, { msg: "Mã đã tồn tại" }] },
      422,
    ),
    new Response("boom", { status: 500 }),
  );
  await assert.rejects(client.request("/projects"), (error) => {
    assert.equal(error.name, "ApiError");
    assert.equal(error.status, 403);
    assert.equal(error.message, "Không có quyền");
    return true;
  });
  await assert.rejects(client.request("/projects"), {
    message: "Tên không hợp lệ, Mã đã tồn tại",
  });
  await assert.rejects(client.request("/projects"), {
    message: "Yêu cầu thất bại (500)",
  });
});

test("a dropped connection becomes a connection error", async () => {
  respondWith(() => {
    throw new TypeError("fetch failed");
  });
  await assert.rejects(client.request("/projects"), (error) => {
    assert.equal(error.status, 0);
    assert.match(error.message, /Không thể kết nối API/);
    return true;
  });
});

test("401 refreshes the session once and replays the request", async () => {
  respondWith(
    new Response(null, { status: 401 }),
    new Response(null, { status: 204 }),
    json({ id: "user" }),
  );
  assert.deepEqual(await client.request("/users/me"), { id: "user" });
  assert.deepEqual(
    calls.map((call) => call.url.replace("http://localhost:8000", "")),
    ["/api/v1/users/me", "/api/v1/auth/refresh", "/api/v1/users/me"],
  );
});

test("a failed refresh dispatches auth-expired and reports 401", async () => {
  respondWith(
    new Response(null, { status: 401 }),
    new Response(null, { status: 401 }),
  );
  await assert.rejects(
    client.request("/users/me"),
    (error) => error.status === 401,
  );
  assert.deepEqual(dispatched, [client.AUTH_EXPIRED_EVENT]);
  assert.equal(calls.length, 2);
});

test("login does not retry through refresh", async () => {
  respondWith(json({ detail: "Sai mật khẩu" }, 401));
  await assert.rejects(
    client.request(
      "/auth/login",
      client.jsonBody("POST", { email: "a@b.c", password: "x" }),
      false,
    ),
    { message: "Sai mật khẩu" },
  );
  assert.equal(calls.length, 1);
  assert.deepEqual(dispatched, []);
});

test("only JSON bodies get a content type header", async () => {
  respondWith(
    new Response(null, { status: 204 }),
    new Response(null, { status: 204 }),
  );
  const headers = () => new Headers(calls.at(-1).init.headers);
  await client.request("/projects", client.jsonBody("PATCH", { name: "A" }));
  assert.equal(headers().get("content-type"), "application/json");
  const form = new FormData();
  form.append("full_name", "An");
  await client.request("/users/me", { method: "PATCH", body: form });
  assert.equal(headers().get("content-type"), null);
});

// Nạp client ở build production với VITE_API_BASE_URL cho trước; envDir trống
// để .env của apps/web không che mất cấu hình đang kiểm tra.
async function loadInProduction(baseUrl) {
  const previous = process.env.VITE_API_BASE_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  if (baseUrl === undefined) delete process.env.VITE_API_BASE_URL;
  else process.env.VITE_API_BASE_URL = baseUrl;
  process.env.NODE_ENV = "production";
  const production = await createServer({
    configFile: false,
    envDir: tmpdir(), // .env của apps/web không che cấu hình đang kiểm tra
    mode: "production",
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  try {
    return { module: await production.ssrLoadModule("/src/api/client.ts") };
  } catch (error) {
    return { error };
  } finally {
    await production.close();
    if (previous === undefined) delete process.env.VITE_API_BASE_URL;
    else process.env.VITE_API_BASE_URL = previous;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
}

test("a production build without an API base URL refuses to start", async () => {
  const { error } = await loadInProduction();
  assert.match(error.message, /Thiếu VITE_API_BASE_URL/);
});

test("production rejects a base URL that is not absolute http(s)", async () => {
  for (const baseUrl of ["not-a-url", "ftp://api.example.com/api/v1"]) {
    const { error } = await loadInProduction(baseUrl);
    assert.match(error.message, /VITE_API_BASE_URL/, baseUrl);
  }
});

test("production rejects loopback API base URLs", async () => {
  for (const baseUrl of [
    "http://localhost:8000/api/v1",
    "http://127.0.0.1:8000/api/v1",
    "http://[::1]:8000/api/v1",
  ]) {
    const { error } = await loadInProduction(baseUrl);
    assert.match(error.message, /loopback/, baseUrl);
  }
});

test("production accepts a public https API base URL", async () => {
  const { module, error } = await loadInProduction(
    "https://api.example.com/api/v1",
  );
  assert.equal(error, undefined);
  assert.equal(module.apiUrl("/projects"), "https://api.example.com/api/v1/projects");
});
