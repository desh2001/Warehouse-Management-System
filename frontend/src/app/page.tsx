import {
  LayoutDashboard,
  Grid2X2,
  Package,
  PackagePlus,
  ClipboardList,
  ArrowLeftRight,
  Route,
  Truck,
  ChartColumn,
  History,
  RefreshCcw,
  Users,
  type LucideIcon,
} from "lucide-react";
import { UsersPage } from "../features/users/UsersPage";
import { Dashboard, Insights } from "./analytics";
import { Slots } from "./slots";
import { Inventory, Receiving } from "./inventory";
import { Picking, Tracking } from "./picking";
const menu: [string, string, LucideIcon, string][] = [
  ["Dashboard", "dashboard.read", LayoutDashboard, "Overview"],
  ["Inventory", "storage.read", Package, "Operations"],
  ["ERP pallets", "storage.erp.read", PackagePlus, "Operations"],
  ["Assignments", "assignment.read", ClipboardList, "Operations"],
  ["Relocations", "relocation.read", ArrowLeftRight, "Operations"],
  ["Pallet tracking", "tracking.read", Route, "Operations"],
  ["Picking", "picking.read", Truck, "Operations"],
  ["Warehouses", "warehouse.read", Warehouse, "Locations"],
  ["Zones", "zone.read", Layers, "Locations"],
  ["Slots", "slot.read", Grid2X2, "Locations"],
  ["Reports", "report.read", ChartColumn, "Insights"],
  ["Audit log", "audit.read", History, "Insights"],
  ["ERP sync", "audit.erp.read", RefreshCcw, "Insights"],
  ["Users", "user.read", Users, "Insights"],
];
import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Warehouse,
  Layers,
  PanelLeft,
  Search,
  ScanBarcode,
  Bell,
  Settings,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  RefreshCw,
  CheckCircle2,
  CirclePause,
  Boxes,
  LogOut,
  HelpCircle,
  ChevronDown,
  Ellipsis,
  Pencil,
  Trash2,
  Power,
  ArrowUpDown,
  Box,
} from "lucide-react";
import { api, list, type Site, type Usage, type User } from "../lib/api-client";
import "./globals.css";

function Brand() {
  return (
    <strong className="brand">
      <Boxes />
      Depot
    </strong>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-labelledby="heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="heading">{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
function App() {
  const [user, setUser] = useState<User>(),
    [busy, setBusy] = useState(!!sessionStorage.getItem("depot.token")),
    [error, fail] = useState("");
  function logout(message = "") {
    sessionStorage.removeItem("depot.token");
    setUser(undefined);
    fail(message);
  }
  useEffect(() => {
    function expire() {
      logout("Session expired. Please sign in again.");
    }
    window.addEventListener("expired", expire);
    if (sessionStorage.getItem("depot.token"))
      api<User>("/auth/me")
        .then((r) => setUser(r.data))
        .catch((e) => logout(e.message))
        .finally(() => setBusy(false));
    return () => window.removeEventListener("expired", expire);
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    fail("");
    try {
      const { data } = await api<{ accessToken: string; user: User }>(
        "/auth/login",
        "POST",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      sessionStorage.setItem("depot.token", data.accessToken);
      setUser(data.user);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (user) return <Workspace user={user} logout={logout} />;
  return (
    <main className="login">
      <form onSubmit={login}>
        <Brand />
        <h1>Sign in</h1>
        <p>Access your warehouse workspace.</p>
        <label>
          Username
          <input
            name="username"
            autoComplete="username"
            required
            minLength={3}
            maxLength={50}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        </label>
        <div role="alert">{error}</div>
        <button className="primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ChevronRight />
        </button>
      </form>
    </main>
  );
}
const match = (r: Site, q: string) =>
  [r.code, r.name, r.address].some((s) =>
    s?.toLowerCase().includes(q.trim().toLowerCase()),
  );
const status = (r: Site) => (
  <span className={"badge " + (r.isActive ? "active" : "")}>
    <i />
    {r.isActive ? "Active" : "Inactive"}
  </span>
);
function Meter({ usage }: { usage?: Usage | null }) {
  if (!usage)
    return <small>{usage === null ? "Unavailable" : "Loading…"}</small>;
  const s = usage.summary;
  return s.totalSlots ? (
    <span className="meter">
      <progress value={s.occupiedSlots} max={s.totalSlots} />
      {s.slotOccupancyPercentage}%
    </span>
  ) : (
    <small>No slots</small>
  );
}
function Workspace({
  user,
  logout,
}: {
  user: User;
  logout: (message?: string) => void;
}) {
  const can = (p: string) =>
    user.roles.includes("SUPER_ADMIN") || user.permissions.includes(p);
  const [sites, setSites] = useState<Site[]>([]),
    [zones, setZones] = useState<Site[]>([]),
    [scope, select] = useState(""),
    [zone, showZones] = useState(false);
  const [loading, load] = useState(true),
    [problem, report] = useState(""),
    [version, reload] = useState(0);
  const [modal, open] = useState(""),
    [record, pick] = useState<Site>(),
    [error, fail] = useState(""),
    [saving, save] = useState(false);
  const [collapsed, collapse] = useState(false),
    [compact, density] = useState(localStorage.getItem("compact") === "true");
  const [q, query] = useState(""),
    [filter, filterBy] = useState(""),
    [page, go] = useState(0),
    [sort, order] = useState(0);
  const [notice, notify] = useState(""),
    [history, log] = useState<string[]>([]),
    [usage, measure] = useState<Record<string, Usage | null>>({});
  const [term, search] = useState(""),
    [results, found] = useState<Site[]>([]);
  const allowed = menu.filter(([, p]) => can(p));
  const [screen, change] = useState(
    can("dashboard.read")
      ? "Dashboard"
      : can("warehouse.read")
        ? "Warehouses"
        : allowed[0]?.[0] || "Access",
  );
  const [code, setCode] = useState("");
  const locations = ["Warehouses", "Zones"].includes(screen);
  function visit(name: string, value = "", warehouse = "") {
    reset();
    change(name);
    setCode(value);
    open("");
    pick(undefined);
    showZones(name === "Zones");
    select(warehouse);
    if (innerWidth < 800) collapse(false);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document.getElementById("main")?.focus({ preventScroll: true }),
    );
  }
  const ctx = {
    can,
    sites,
    scope,
    visit,
    code,
    announce: (message: string) => {
      notify(message);
      log((h) => [message, ...h].slice(0, 30));
    },
  };
  const parent = sites.find((r) => r.id === scope);
  const kind = zone ? "zone" : "warehouse",
    title = zone ? "Zones" : "Warehouses",
    base = "/" + kind + "s";
  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");
  const current = record?.warehouseId ? "zone" : "warehouse";
  const action = record?.isActive ? "deactivate" : "activate";
  function reset() {
    query("");
    filterBy("");
    go(0);
    order(0);
  }
  function navigate(z: boolean, id: string) {
    visit(z ? "Zones" : "Warehouses", "", id);
  }
  function dialog(name: string, item?: Site) {
    pick(item);
    fail("");
    search("");
    found([]);
    open(name);
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        if (!modal && !document.querySelector("dialog[open]")) dialog("Search");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [modal]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => notify(""), 4000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  useEffect(() => {
    let live = true;
    load(true);
    report("");
    setZones([]);
    measure({});
    async function fetchData() {
      if (!can("warehouse.read"))
        throw Error("Ask your administrator for warehouse read access.");
      const all = await list("/warehouses");
      if (!live) return;
      setSites(all);
      if (zone) {
        const ids = all.filter((r) => !scope || scope === r.id);
        const rows: Site[] = [];
        for (const site of ids) {
          if (!live) return;
          rows.push(...(await list("/warehouses/" + site.id + "/zones")));
        }
        if (live) setZones(rows);
      }
    }
    fetchData()
      .catch((e) => live && report(e.message))
      .finally(() => live && load(false));
    return () => {
      live = false;
    };
  }, [zone, scope, version]);
  const rows = (
    zone ? zones : sites.filter((r) => !scope || r.id === scope)
  ).filter((r) => match(r, q) && (!filter || String(r.isActive) === filter));
  if (sort) rows.sort((a, b) => sort * a.name.localeCompare(b.name));
  const visible = rows.slice(page * 10, page * 10 + 10);
  const paths = locations ? visible.map((r) => base + "/" + r.id) : [];
  if (record && modal === "Details")
    paths.push("/" + current + "s/" + record.id);
  const pathKey = [...new Set(paths)].join(",");
  useEffect(() => {
    if (loading || problem || !pathKey) return;
    let live = true;
    const queue = pathKey.split(",").filter((p) => usage[p] === undefined);
    async function worker() {
      while (live && queue.length) {
        const path = queue.shift()!;
        const data = await api<Usage>(path + "/occupancy")
          .then((r) => r.data)
          .catch(() => null);
        if (live) measure((prev) => ({ ...prev, [path]: data }));
      }
    }
    for (let i = 0; i < 3; i++) void worker();
    return () => {
      live = false;
    };
  }, [pathKey, loading, problem, version]);
  async function lookup(e: FormEvent) {
    e.preventDefault();
    if (!term.trim()) return;
    if (modal === "Scan barcode" && can("tracking.read")) {
      visit("Pallet tracking", term.trim());
      return;
    }
    save(true);
    fail("");
    found([]);
    try {
      const hits = sites.filter((r) => match(r, term));
      if (can("zone.read"))
        for (const site of sites) {
          const items = await list(
            "/warehouses/" +
              site.id +
              "/zones?search=" +
              encodeURIComponent(term.trim()),
          );
          hits.push(...items);
        }
      found(hits);
      if (!hits.length)
        fail("No matching warehouse or zone. Check the code and try again.");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      save(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(
      Array.from(new FormData(e.currentTarget), ([k, v]) => [
        k,
        String(v).trim(),
      ]),
    );
    const path = record
      ? "/" + current + "s/" + record.id
      : zone
        ? "/warehouses/" + data.warehouse + "/zones"
        : base;
    delete data.warehouse;
    save(true);
    fail("");
    try {
      if (modal === "Delete") await api(path, "DELETE");
      else if (modal === "Status") await api(path + "/" + action, "PATCH");
      else await api(path, record ? "PUT" : "POST", data);
      const message =
        (data.name || record?.name) +
        " " +
        (modal === "Delete"
          ? "deleted"
          : modal === "Status"
            ? action + "d"
            : record
              ? "updated"
              : "created") +
        ".";
      notify(message);
      log((h) => [message, ...h].slice(0, 30));
      open("");
      reset();
      reload((v) => v + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      save(false);
    }
  }
  const active = rows.filter((r) => r.isActive).length;
  const summary = [
    {
      label: "Total " + kind + "s",
      value: rows.length,
      Icon: zone ? Layers : Warehouse,
    },
    { label: "Active", value: active, Icon: CheckCircle2 },
    { label: "Inactive", value: rows.length - active, Icon: CirclePause },
    {
      label: zone ? "Total slots" : "Total zones",
      value: rows.reduce(
        (n, r) => n + (r._count[zone ? "slots" : "zones"] || 0),
        0,
      ),
      Icon: zone ? Box : Layers,
    },
  ];
  const detail = usage["/" + current + "s/" + record?.id];
  const profile = (
    <>
      <span className="avatar">{initials}</span>
      <span className="text">
        {user.name}
        <small>{user.roles.join(", ")}</small>
      </span>
    </>
  );

  return (
    <div
      className={
        "shell " + (collapsed ? "toggle " : "") + (compact ? "compact" : "")
      }
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside>
        <header>
          <Brand />
          <button aria-label="Close navigation" onClick={() => collapse(false)}>
            <X />
          </button>
        </header>
        <small className="text">{parent?.name || "Warehouse management"}</small>
        <nav aria-label="Workspace">
          {allowed.map(([name, , Icon, group], index) => (
            <div key={name}>
              {group !== allowed[index - 1]?.[3] && group !== "Overview" && (
                <small className="text">{group.toUpperCase()}</small>
              )}
              <button
                title={name}
                aria-label={name}
                aria-current={screen === name ? "page" : undefined}
                onClick={() =>
                  visit(name, "", group === "Locations" ? scope : "")
                }
              >
                <Icon />
                <span className="text">{name}</span>
              </button>
            </div>
          ))}
        </nav>
        <button title="Help" onClick={() => dialog("Help")}>
          <HelpCircle />
          <span className="text">Help</span>
        </button>
        <button title="Settings" onClick={() => dialog("Settings")}>
          <Settings />
          <span className="text">Settings</span>
        </button>
        <button
          className="account"
          title="Profile"
          onClick={() => dialog("Profile")}
        >
          {profile}
        </button>
      </aside>
      <div className="body">
        <header className="top">
          <button
            aria-label="Toggle navigation"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <span className="crumb">
            {allowed.find(([name]) => name === screen)?.[3]} <ChevronRight />{" "}
            <b>{screen}</b>
          </span>
          <button
            className="find"
            aria-label="Global search"
            onClick={() => dialog("Search")}
          >
            <Search />
            <span>
              Search <kbd>Ctrl K</kbd>
            </span>
          </button>
          <button
            aria-label="Scan barcode"
            title="Scan barcode"
            onClick={() => dialog("Scan barcode")}
          >
            <ScanBarcode />
          </button>
          {locations && (
            <div className="selector">
              <Warehouse />
              <select
                aria-label="Warehouse scope"
                value={scope}
                onChange={(e) => navigate(zone, e.target.value)}
              >
                <option value="">All warehouses</option>
                {sites.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
          )}
          <button
            aria-label="Notifications"
            onClick={() => dialog("Notifications")}
          >
            <Bell />
          </button>
          <button aria-label="Profile" onClick={() => dialog("Profile")}>
            <span className="avatar">{initials}</span>
          </button>
        </header>
        <main id="main" tabIndex={-1}>
          {!locations ? (
            <div className="ops" key={screen + code + scope}>
              {screen === "Dashboard" ? (
                <Dashboard {...ctx} />
              ) : screen === "Inventory" ? (
                <Inventory {...ctx} />
              ) : screen === "ERP pallets" ? (
                <Receiving {...ctx} />
              ) : screen === "Picking" ? (
                <Picking {...ctx} />
              ) : screen === "Pallet tracking" ? (
                <Tracking {...ctx} />
              ) : screen === "Slots" ? (
                loading ? (
                  <p role="status">Loading locations…</p>
                ) : problem ? (
                  <p role="alert">{problem}</p>
                ) : (
                  <Slots {...ctx} />
                )
              ) : screen === "Access" ? (
                <p>Ask your administrator to grant access to a workspace.</p>
              ) : screen === "Users" ? (
                <UsersPage />
              ) : (
                <Insights name={screen} ctx={ctx} />
              )}
            </div>
          ) : (
            <>
              <header>
                <div>
                  <h1>{title}</h1>
                  <p>
                    {zone
                      ? "Manage storage zones and check slot occupancy."
                      : "Manage warehouse locations, zones and occupancy."}
                  </p>
                </div>
                {can(kind + ".create") && (
                  <button
                    className="primary"
                    disabled={
                      loading ||
                      !!problem ||
                      (zone &&
                        !(parent ? [parent] : sites).some((r) => r.isActive))
                    }
                    onClick={() => dialog("Add")}
                  >
                    <Plus />
                    Add {kind}
                  </button>
                )}
              </header>
              {zone &&
                !loading &&
                !(parent ? [parent] : sites).some((r) => r.isActive) && (
                  <p>Choose an active warehouse to add zones.</p>
                )}
              <section className="stats" aria-label="Filtered totals">
                {summary.map(({ label, value, Icon }) => (
                  <div key={label}>
                    <Icon />
                    <div>
                      {label}
                      <strong>{loading || problem ? "—" : value}</strong>
                    </div>
                  </div>
                ))}
              </section>
              <section className="panel">
                <div className="tools">
                  <label className="field">
                    <Search />
                    <input
                      aria-label={"Search " + title}
                      type="search"
                      placeholder={"Search " + kind + "s…"}
                      value={q}
                      onChange={(e) => {
                        query(e.target.value);
                        go(0);
                      }}
                    />
                  </label>
                  <select
                    aria-label="Status"
                    value={filter}
                    onChange={(e) => {
                      filterBy(e.target.value);
                      go(0);
                    }}
                  >
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                  <button
                    className="outline"
                    title="Refresh"
                    aria-label="Refresh"
                    disabled={loading}
                    onClick={() => {
                      go(0);
                      reload(version + 1);
                    }}
                  >
                    <RefreshCw />
                  </button>
                </div>
                <div className="scroll">
                  <table aria-label={title}>
                    <thead>
                      <tr>
                        <th
                          aria-sort={
                            sort === 1
                              ? "ascending"
                              : sort
                                ? "descending"
                                : "none"
                          }
                        >
                          <button onClick={() => order(sort === 1 ? -1 : 1)}>
                            {zone ? "Zone" : "Warehouse"}
                            <ArrowUpDown />
                          </button>
                        </th>
                        <th>{zone ? "Warehouse" : "Address"}</th>
                        <th>{zone ? "Slots" : "Zones"}</th>
                        <th>Occupancy</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!loading &&
                        !problem &&
                        visible.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <button
                                className="name"
                                onClick={() => dialog("Details", r)}
                              >
                                {zone ? <Layers /> : <Warehouse />}
                                <span>
                                  {r.name}
                                  <small>{r.code}</small>
                                </span>
                              </button>
                            </td>
                            <td>
                              {zone
                                ? sites.find((w) => w.id === r.warehouseId)
                                    ?.name
                                : r.address || "—"}
                            </td>
                            <td>{zone ? r._count.slots : r._count.zones}</td>
                            <td>
                              <Meter usage={usage[base + "/" + r.id]} />
                            </td>
                            <td>{status(r)}</td>
                            <td>
                              <button
                                aria-label={"Actions for " + r.name}
                                onClick={() => dialog("Details", r)}
                              >
                                <Ellipsis />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {(loading || problem || !visible.length) && (
                  <div className="empty" role="status">
                    {loading
                      ? "Loading " + kind + "s…"
                      : problem || "No " + kind + "s found."}
                    {!loading &&
                      (problem ? (
                        <button onClick={() => reload(version + 1)}>
                          Retry
                        </button>
                      ) : (
                        <button onClick={() => navigate(zone, "")}>
                          Clear filters
                        </button>
                      ))}
                  </div>
                )}
                <footer>
                  <span role="status">
                    {rows.length}{" "}
                    {rows.length === 1 ? kind : title.toLowerCase()}
                  </span>
                  <button
                    aria-label="Previous page"
                    disabled={!page}
                    onClick={() => go(page - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  {page + 1} / {Math.max(1, Math.ceil(rows.length / 10))}
                  <button
                    aria-label="Next page"
                    disabled={(page + 1) * 10 >= rows.length}
                    onClick={() => go(page + 1)}
                  >
                    <ChevronRight />
                  </button>
                </footer>
              </section>
            </>
          )}
          <div role="status">
            {notice && (
              <div className="toast">
                <CheckCircle2 />
                {notice}
              </div>
            )}
          </div>
        </main>
      </div>
      {modal && (
        <Modal
          key={modal}
          title={
            modal === "Details"
              ? record!.name
              : modal === "Status"
                ? action === "activate"
                  ? "Activate warehouse"
                  : "Deactivate warehouse"
                : ["Edit", "Add", "Delete"].includes(modal)
                  ? modal + " " + (record ? current : kind)
                  : modal
          }
          close={() => !saving && open("")}
        >
          {modal === "Profile" && (
            <>
              {profile}
              <p>@{user.username}</p>
              <button
                className="outline"
                disabled={saving}
                onClick={async () => {
                  save(true);
                  try {
                    await api("/auth/logout", "POST");
                    logout();
                  } catch {
                    logout(
                      "Signed out locally. Server sign-out could not be confirmed.",
                    );
                  }
                }}
              >
                <LogOut />
                Sign out
              </button>
            </>
          )}
          {modal === "Settings" && (
            <label>
              <input
                type="checkbox"
                checked={compact}
                onChange={() => {
                  density(!compact);
                  localStorage.setItem("compact", String(!compact));
                }}
              />{" "}
              Compact table rows
            </label>
          )}
          {modal === "Help" && (
            <>
              <p>
                Use Locations to set up warehouses, zones and slots. Set
                capacity from the slot details. Select a name to check occupancy
                or make changes.
              </p>
              <p>
                From Inventory, select Assign for received units or Relocate for
                stored units. Use Ctrl K for search. Use Scan barcode with a
                keyboard scanner and press Enter.
              </p>
              <p>
                Occupancy counts active slots containing stock. Empty slots may
                be blocked. Contact your administrator for missing permissions.
              </p>
            </>
          )}
          {modal === "Notifications" &&
            (history.length ? (
              history.map((item, i) => <p key={i}>{item}</p>)
            ) : (
              <p>No changes made in this session.</p>
            ))}
          {["Search", "Scan barcode"].includes(modal) && (
            <form onSubmit={lookup}>
              <label>
                {modal === "Search"
                  ? "Warehouse or zone name or code"
                  : can("tracking.read")
                    ? "Scan or type a pallet code"
                    : "Scan or type a location code"}
                <input
                  autoFocus
                  required
                  value={term}
                  onChange={(e) => {
                    search(e.target.value);
                    found([]);
                  }}
                />
              </label>
              <button disabled={saving} className="primary">
                {saving ? "Searching…" : "Search"}
              </button>
              {term.trim() && can("tracking.read") && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => visit("Pallet tracking", term.trim())}
                >
                  Track pallet “{term.trim()}”
                </button>
              )}
              {term.trim() && can("storage.read") && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => visit("Inventory", "find:" + term.trim())}
                >
                  Find inventory “{term.trim()}”
                </button>
              )}
              {results.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => dialog("Details", r)}
                >
                  {r.code} · {r.name}{" "}
                  {sites.find((s) => s.id === r.warehouseId)?.name}
                </button>
              ))}
            </form>
          )}
          {modal === "Details" && record && (
            <>
              <p>
                {record.code} · {status(record)}
              </p>
              <p>
                {record.address ||
                  sites.find((s) => s.id === record.warehouseId)?.name}
              </p>
              <p>{record.description}</p>
              <h3>Slot occupancy</h3>
              <Meter usage={detail} />
              {detail && (
                <>
                  <p>
                    {detail.summary.occupiedSlots} of{" "}
                    {detail.summary.totalSlots} occupied{" "}
                    {detail.summary.blockedSlots !== undefined &&
                      " · " + detail.summary.blockedSlots + " blocked"}
                  </p>
                  {detail.capacityUtilization
                    .filter((c) => c.capacity || c.maximum)
                    .map((c) => (
                      <p key={c.unit}>
                        {c.unit} · {c.used} / {c.capacity ?? c.maximum}
                      </p>
                    ))}
                </>
              )}
              <footer>
                {current === "zone" && can("slot.read") && (
                  <button
                    onClick={() =>
                      visit("Slots", record.id, record.warehouseId)
                    }
                  >
                    View slots
                  </button>
                )}
                {current === "warehouse" && can("zone.read") && (
                  <button onClick={() => navigate(true, record.id)}>
                    View zones
                  </button>
                )}
                {current === "warehouse" && can("warehouse." + action) && (
                  <button
                    className="outline"
                    onClick={() => dialog("Status", record)}
                  >
                    <Power />
                    {record.isActive ? "Deactivate" : "Activate"}
                  </button>
                )}
                {current === "zone" && can("zone.delete") && (
                  <button
                    className="outline"
                    disabled={!!record._count.slots}
                    title="Only zones without slots can be deleted"
                    onClick={() => dialog("Delete", record)}
                  >
                    <Trash2 />
                    Delete
                  </button>
                )}
                {can(current + ".update") && (
                  <button
                    className="primary"
                    onClick={() => dialog("Edit", record)}
                  >
                    <Pencil />
                    Edit
                  </button>
                )}
              </footer>
            </>
          )}
          {["Add", "Edit", "Delete", "Status"].includes(modal) && (
            <form onSubmit={submit}>
              {modal === "Delete" || modal === "Status" ? (
                <p>
                  {modal === "Delete"
                    ? "Permanently delete"
                    : record?.isActive
                      ? "Deactivate"
                      : "Activate"}{" "}
                  <b>{record?.name}</b>?{" "}
                  {modal === "Delete"
                    ? "This cannot be undone."
                    : record?.isActive
                      ? "New zones cannot be added while inactive."
                      : ""}
                </p>
              ) : (
                <>
                  {zone && !record && (
                    <label>
                      Warehouse
                      <select name="warehouse" required defaultValue={scope}>
                        <option value="">Choose a warehouse</option>
                        {sites
                          .filter((s) => s.isActive)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Name
                    <input
                      name="name"
                      required
                      pattern=".*\S.*\S.*"
                      title="Enter at least two non-space characters"
                      maxLength={150}
                      defaultValue={record?.name}
                    />
                  </label>
                  <label>
                    Code
                    <input
                      name="code"
                      required
                      pattern=".*\S.*\S.*"
                      title="Enter at least two non-space characters"
                      maxLength={50}
                      defaultValue={record?.code}
                    />
                  </label>
                  {(record ? current : kind) === "warehouse" && (
                    <label>
                      Address (optional)
                      <input
                        name="address"
                        maxLength={500}
                        defaultValue={record?.address || ""}
                      />
                    </label>
                  )}
                  <label>
                    Description (optional)
                    <textarea
                      name="description"
                      maxLength={500}
                      defaultValue={record?.description || ""}
                    />
                  </label>
                </>
              )}
              <footer>
                <button
                  disabled={saving}
                  type="button"
                  onClick={() => open("")}
                >
                  Cancel
                </button>
                <button
                  disabled={saving}
                  className={
                    modal === "Delete" ||
                    (modal === "Status" && record?.isActive)
                      ? "danger"
                      : "primary"
                  }
                >
                  {saving
                    ? "Saving…"
                    : modal === "Status"
                      ? record?.isActive
                        ? "Deactivate"
                        : "Activate"
                      : modal === "Delete"
                        ? "Delete"
                        : modal === "Add"
                          ? "Add " + kind
                          : "Save changes"}
                </button>
              </footer>
            </form>
          )}
          <div role="alert">{error}</div>
        </Modal>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
