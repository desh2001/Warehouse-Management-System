import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

function exerciseWorkspace() {
  const site = {
    id: "1",
    name: "North",
    code: "WH",
    isActive: true,
    _count: { zones: 1 },
  };
  const slot = {
    ...site,
    id: "3",
    name: "Rack",
    code: "R1",
    storageType: "PALLET",
    capacityRules: [],
    _count: { contents: 0 },
  };
  const unit = {
    id: "4",
    externalRef: "PAL-1",
    status: "RECEIVED",
    storageType: "PALLET",
    quantity: 1,
    contents: [],
  };
  const task = {
    id: "5",
    pickingCode: "PK1",
    container: { containerNo: "CN" },
    status: "DRAFT",
    _count: { items: 1 },
    items: [
      {
        palletCode: "PAL-1",
        status: "PENDING",
        sourceSlot: slot,
        requestedQuantity: 1,
      },
    ],
  };
  const pagination = { page: 1, totalPages: 1, total: 1 };
  const mocks = {
    "/auth/login": {
      accessToken: "test",
      user: { name: "Test User", roles: ["SUPER_ADMIN"], permissions: [] },
    },
    "/warehouses": [site],
    "/warehouses/1/zones": {
      items: [
        {
          ...site,
          id: "2",
          name: "Cold",
          warehouseId: "1",
          _count: { slots: 1 },
        },
      ],
      pagination,
    },
    "/zones/2/slots": { items: [slot], pagination },
    "/slots/3/occupancy": { summary: {}, capacity: [] },
    "/storage/slots/3/contents": { contents: [] },
    "/dashboard/overview": {
      warehouses: { total: 1 },
      zones: { total: 1 },
      slots: {
        active: 2,
        occupied: 1,
        available: 1,
        blocked: 0,
        occupancyPercentage: 50,
      },
      assignments: { pending: 0 },
      dispatch: { reconciliation: {} },
      generatedAt: new Date().toISOString(),
    },
    "/dashboard/storage-summary": { total: 1, pallets: 1, boxes: 0, other: 0 },
    "/dashboard/recent-movements": [],
    "/storage": { records: [unit], pagination },
    "/storage/erp-pallets": [{ id: "7", palletNumber: "ERP1" }],
    "/assignments/recommend": [
      {
        slotId: "3",
        slotCode: "R1",
        warehouseName: "North",
        zoneName: "Cold",
        reason: ["Compatible"],
        availableCapacity: { COUNT: 2 },
      },
    ],
    "/assignments/confirm": {},
    "/assignments": { records: [], pagination },
    "/relocations": { records: [], pagination },
    "/picking": { tasks: [task], pagination },
    "/picking/5": task,
    "/reports/warehouse-occupancy": [
      { warehouseName: "North", warehouseCode: "WH", occupancyPercentage: 50 },
    ],
    "/audit-logs/summary": { userActivity: { logins: 1 } },
    "/audit-logs": { logs: [], pagination },
    "/audit-logs/erp-sync": { logs: [], pagination },
  };
  window.fetch = async (url) => {
    const key = new URL(url).pathname.split("/api/v1")[1];
    const data =
      mocks[key] ??
      (key.endsWith("occupancy")
        ? {
            summary: {
              totalSlots: 2,
              occupiedSlots: 1,
              slotOccupancyPercentage: 50,
            },
            capacityUtilization: [],
          }
        : null);
    if (!data) throw Error(key);
    return Response.json({
      success: true,
      ...(data.records ? data : { data, pagination }),
    });
  };
  const wait = () => new Promise((r) => setTimeout(r, 150));
  const click = async (s) => {
    const el = document.querySelector(s);
    if (!el) throw Error(s);
    el.click();
    await wait();
  };
  const expect = (text) => {
    if (!document.body.innerText.includes(text)) throw Error("Missing " + text);
  };
  const navigate = async (name) => {
    if (innerWidth < 800) await click('[aria-label="Toggle navigation"]');
    await click('nav button[title="' + name + '"]');
    expect(name);
  };
  onload = async () => {
    try {
      await wait();
      document.querySelector("[name=username]").value = "test";
      document.querySelector("[name=password]").value = "test";
      await click(".login button");
      expect("50%");
      await navigate("Inventory");
      expect("PAL-1");
      await click("tbody td:last-child button");
      expect("Select R1");
      await click(".choice button");
      await click("dialog footer .primary");
      expect("assigned to R1");
      await navigate("Warehouses");
      await click(".name");
      await click("dialog footer button");
      expect("Cold");
      await click(".name");
      await click("dialog footer button");
      expect("Rack");
      await click("tbody button");
      expect("Set capacity");
      await click("dialog [aria-label=Close]");
      await navigate("Picking");
      await click("tbody button");
      await click("dialog tbody button");
      expect("Confirm pick");
      await click("dialog [aria-label=Close]");
      await click("dialog [aria-label=Close]");
      for (const name of [
        "ERP pallets",
        "Assignments",
        "Relocations",
        "Pallet tracking",
        "Reports",
        "Audit log",
        "ERP sync",
      ]) {
        await navigate(name);
        if (
          !document.querySelector("main h1") ||
          [...document.querySelectorAll(".ops [role=alert]")].some(
            (el) => el.innerText,
          )
        )
          throw Error(name);
      }
      document.body.innerText = "PASS";
    } catch (e) {
      document.body.innerText =
        "FAIL " + e + " " + document.body.innerText.slice(-140);
    }
  };
}
const temp = mkdtempSync(join(tmpdir(), "depot-ui-"));
const edge =
  process.env.CHROME_BIN ||
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
function asset(ext) {
  const names = readdirSync("dist/assets").filter((n) => n.endsWith(ext));
  assert.equal(names.length, 1);
  return readFileSync("dist/assets/" + names[0], "utf8");
}
try {
  const file = join(temp, "smoke.html");
  writeFileSync(
    file,
    "<!doctype html><meta charset=utf-8><style>" +
      asset(".css") +
      "</style><div id=root></div><script>(" +
      exerciseWorkspace.toString() +
      ")()</script><script type=module>" +
      asset(".js") +
      "</script>",
  );
  const html = execFileSync(
    edge,
    [
      "--headless",
      "--disable-gpu",
      "--no-first-run",
      "--user-data-dir=" + join(temp, "profile"),
      "--virtual-time-budget=12000",
      "--dump-dom",
      pathToFileURL(file).href,
    ],
    {
      encoding: "utf8",
      timeout: 120000,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  assert.ok(html.includes("<body>PASS</body>"), html.slice(-400));
  console.log("Workspace smoke test passed");
} finally {
  rmSync(temp, {
    recursive: true,
    force: true,
    maxRetries: 4,
    retryDelay: 250,
  });
}
