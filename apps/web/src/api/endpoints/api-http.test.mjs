import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server;
let originalNodeEnv;
let tasksApi, notificationsApi, checklistsApi, watchersApi, taskLinksApi, viewsApi;
const originalFetch = globalThis.fetch;
const calls = [];

before(async () => {
  // Guard production bám NODE_ENV; shell CI có thể đặt production nên ép dev.
  originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  tasksApi = await server.ssrLoadModule("/src/api/endpoints/tasks.ts");
  notificationsApi = await server.ssrLoadModule(
    "/src/api/endpoints/notifications.ts",
  );
  checklistsApi = await server.ssrLoadModule("/src/api/endpoints/checklists.ts");
  watchersApi = await server.ssrLoadModule("/src/api/endpoints/watchers.ts");
  taskLinksApi = await server.ssrLoadModule("/src/api/endpoints/task-links.ts");
  viewsApi = await server.ssrLoadModule("/src/api/endpoints/views.ts");
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  };
});

after(async () => {
  globalThis.fetch = originalFetch;
  await server?.close();
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

test("task writes send status_id and do not send a status key", async () => {
  await tasksApi.updateTask("project", "task", { status_id: "status" });
  const call = calls.at(-1);
  assert.match(call.url, /\/projects\/project\/tasks\/task$/);
  assert.deepEqual(JSON.parse(call.init.body), { status_id: "status" });
  assert.equal(call.init.credentials, "include");
});

test("notification actions use their M1 endpoints", async () => {
  await notificationsApi.listNotifications(50, true);
  const url = new URL(calls.at(-1).url);
  assert.equal(url.searchParams.get("offset"), "50");
  assert.equal(url.searchParams.get("limit"), "50");
  assert.equal(url.searchParams.get("unread_only"), "true");
  await notificationsApi.markNotificationRead("notice");
  assert.match(calls.at(-1).url, /\/notifications\/notice\/read$/);
  await notificationsApi.markAllNotificationsRead();
  assert.match(calls.at(-1).url, /\/notifications\/read-all$/);
});

test("saved view filters serialize repeated values and preserve paging", async () => {
  await tasksApi.listTasks("p", {
    offset: 50,
    limit: 50,
    filters: {
      q: "a_b",
      status_ids: ["a", "b"],
      label_ids: ["label"],
      assignee_ids: ["user"],
      priorities: ["high", "highest"],
      unassigned: true,
      include_archived: true,
      due: "week",
    },
  });
  const params = new URL(calls.at(-1).url).searchParams;
  assert.deepEqual(params.getAll("status_id"), ["a", "b"]);
  assert.deepEqual(params.getAll("priority"), ["high", "highest"]);
  assert.equal(params.get("label_id"), "label");
  assert.equal(params.get("assignee_id"), "user");
  assert.equal(params.get("q"), "a_b");
  assert.equal(params.get("offset"), "50");
  assert.equal(params.get("unassigned"), "true");
  assert.equal(params.get("include_archived"), "true");
  assert.equal(params.get("due"), "week");
});

test("checklist, watcher and link writes use contract paths and payloads", async () => {
  await checklistsApi.updateChecklist("p", "t", "c", "Phát hành");
  assert.match(calls.at(-1).url, /\/projects\/p\/tasks\/t\/checklists\/c$/);
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { title: "Phát hành" });
  await checklistsApi.updateChecklistItem("p", "t", "c", "i", { done: true });
  assert.match(
    calls.at(-1).url,
    /\/projects\/p\/tasks\/t\/checklists\/c\/items\/i$/,
  );
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { done: true });
  await checklistsApi.updateChecklistItem("p", "t", "c", "i", {
    content: "Review",
    position: 2.5,
  });
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), {
    content: "Review",
    position: 2.5,
  });
  await watchersApi.updateWatcher("p", "t", false);
  assert.equal(calls.at(-1).init.method, "PUT");
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { subscribed: false });
  await taskLinksApi.createLink("p", "t", "other", "blocks");
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), {
    target_task_id: "other",
    kind: "blocks",
  });
});

test("saved view rename sends only the updated name", async () => {
  await viewsApi.updateView("p", "v", { name: "Bản mới" });
  assert.match(calls.at(-1).url, /\/projects\/p\/views\/v$/);
  assert.equal(calls.at(-1).init.method, "PATCH");
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { name: "Bản mới" });
});

test("filtered layouts fetch every page with the same filters", async () => {
  const previous = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(new URL(url));
    const offset = Number(urls.at(-1).searchParams.get("offset"));
    const page =
      offset === 0
        ? Array.from({ length: 100 }, (_, id) => ({ id }))
        : [{ id: 100 }];
    return Response.json(page);
  };
  try {
    const result = await tasksApi.listAllTasks("p", false, {
      status_ids: ["a", "b"],
      include_archived: true,
    });
    assert.equal(result.length, 101);
    assert.deepEqual(
      urls.map((url) => url.searchParams.get("offset")),
      ["0", "100"],
    );
    for (const url of urls) {
      assert.deepEqual(url.searchParams.getAll("status_id"), ["a", "b"]);
      assert.equal(url.searchParams.get("include_archived"), "true");
    }
  } finally {
    globalThis.fetch = previous;
  }
});
