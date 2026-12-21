import { useState } from "react";
import { Warehouse, Layers, Grid2X2, Package, ArrowRight } from "lucide-react";
import {
  type Context,
  type Move,
  type Unit,
  type Place,
  Title,
  Window,
  Facts,
  Directory,
  Filters,
  Grid,
  Refresh,
  useData,
  moveHeads,
  moveCells,
  place,
  human,
  date,
  badge,
  statuses,
} from "./controls";
type Overview = {
  warehouses: { total: number };
  zones: { total: number };
  slots: {
    total: number;
    active: number;
    available: number;
    blocked: number;
    occupied: number;
    occupancyPercentage: number;
  };
  assignments: { pending: number };
  dispatch: { reconciliation: Record<string, number> };
  generatedAt: string;
};
type Assignment = {
  storageUnit: Unit;
  slot: Place;
  assignedAt: string;
  status: string;
  notes?: string;
};
export function Dashboard({ can, visit }: Context) {
  const [tick, refresh] = useState(0);
  const { data: d, feedback } = useData<Overview>("/dashboard/overview", tick);
  const units = useData<{
    total: number;
    pallets: number;
    boxes: number;
    other: number;
  }>("/dashboard/storage-summary", tick);
  const recent = useData<Move[]>("/dashboard/recent-movements?limit=6", tick);
  const [pending, show] = useState(false);
  return (
    <>
      <Title
        title="Dashboard"
        hint={"All warehouses" + (d ? " · Updated " + date(d.generatedAt) : "")}
      >
        <div className="inline">
          <Refresh click={() => refresh(tick + 1)} />
          {can("storage.read") && (
            <button className="primary" onClick={() => visit("Inventory")}>
              Open inventory
              <ArrowRight />
            </button>
          )}
        </div>
      </Title>
      {feedback}
      {d && (
        <>
          <section className="stats">
            {[
              {
                Icon: Warehouse,
                label: "Warehouses",
                value: d.warehouses.total,
              },
              { Icon: Layers, label: "Zones", value: d.zones.total },
              { Icon: Grid2X2, label: "Active slots", value: d.slots.active },
              {
                Icon: Package,
                label: "Storage units",
                value: units.data?.total ?? "—",
              },
            ].map(({ Icon, label, value }) => (
              <div key={label}>
                <Icon />
                <div>
                  {label}
                  <strong>{value}</strong>
                </div>
              </div>
            ))}
          </section>
          <div className="insights">
            <section className="panel">
              <h2>Slot occupancy</h2>
              <div className="util">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="49" />
                  <circle
                    cx="60"
                    cy="60"
                    r="49"
                    pathLength="100"
                    strokeDasharray={d.slots.occupancyPercentage + " 100"}
                  />
                  <text x="60" y="66" textAnchor="middle">
                    {d.slots.occupancyPercentage}%
                  </text>
                </svg>
                <div>
                  <p>
                    Occupied <b>{d.slots.occupied}</b>
                  </p>
                  <p>
                    With capacity <b>{d.slots.available}</b>
                  </p>
                  <p>
                    Blocked <b>{d.slots.blocked}</b>
                  </p>
                </div>
              </div>
              <small>Occupied slots may still have capacity.</small>
            </section>
            <section className="panel">
              <h2>Work queue</h2>
              <button className="line" onClick={() => show(true)}>
                Pending assignments <b>{d.assignments.pending}</b>
                <ArrowRight />
              </button>
              {["DRAFT", "IN_PROGRESS", "PICKED", "DISPATCH_PENDING"].map(
                (s) => (
                  <p className="line" key={s}>
                    {s === "PICKED"
                      ? "Ready for dispatch review"
                      : s === "DRAFT"
                        ? "Draft picking lists"
                        : human(s)}
                    <b>{d.dispatch.reconciliation[s] || 0}</b>
                  </p>
                ),
              )}
            </section>
            <section className="panel">
              <h2>Inventory mix</h2>
              {units.feedback}
              {units.data &&
                ["pallets", "boxes", "other"].map((k) => {
                  const n = units.data![k as "boxes" | "other" | "pallets"];
                  return (
                    <div key={k} className="mix">
                      <p>
                        {k}
                        <b>{n}</b>
                      </p>
                      <progress value={n} max={units.data!.total || 1} />
                    </div>
                  );
                })}
            </section>
          </div>
          <section className="panel">
            <header>
              <h2>Recent movements</h2>
              {can("report.read") && (
                <button onClick={() => visit("Reports", "Movements")}>
                  View report
                  <ArrowRight />
                </button>
              )}
            </header>
            {recent.feedback || (
              <Grid
                heads={moveHeads}
                rows={recent.data?.map(moveCells) || []}
                empty="New storage movements will appear here."
              />
            )}
          </section>
        </>
      )}
      {pending && (
        <Window title="Pending assignments" close={() => show(false)}>
          <Directory<Assignment>
            path="/dashboard/pending-assignments"
            field="assignments"
            heads={["Unit", "Slot", "Assigned"]}
            cells={(r) => [
              r.storageUnit?.externalRef,
              place(r.slot),
              date(r.assignedAt),
            ]}
          />
        </Window>
      )}
    </>
  );
}
type Occupancy = {
  warehouseName: string;
  warehouseCode: string;
  totalZones: number;
  activeSlots: number;
  occupiedSlots: number;
  availableEmptySlots: number;
  blockedSlots: number;
  occupancyPercentage: number;
};
type Dispatch = {
  pickingCode: string;
  status: string;
  erpReference: string;
  erpStatus: string;
  totalPallets: number;
  pickedPallets: number;
  createdAt: string;
  items: {
    palletCode: string;
    status: string;
    requestedQuantity: string;
    pickedQuantity: string;
  }[];
};
type Audit = {
  action: string;
  description: string;
  user?: { username: string };
  entityType: string;
  entityId: string;
  createdAt: string;
  oldData: unknown;
  newData: unknown;
  ipAddress: string;
};
type Sync = {
  operation: string;
  entityType: string;
  reference: string;
  status: string;
  startedAt: string;
  completedAt: string;
  errorMessage: string;
};
function Changes({ value }: { value: unknown }) {
  return value == null ? <>—</> : <pre>{JSON.stringify(value, null, 2)}</pre>;
}
export function Insights({ name, ctx }: { name: string; ctx: Context }) {
  const [view, change] = useState(
    name === "Reports" ? ctx.code || "Occupancy" : name,
  );
  const [query, apply] = useState("");
  const [audit, inspect] = useState<Audit>(),
    [dispatch, review] = useState<Dispatch>();
  const summary = useData<{
    totalLogs: number;
    userActivity: { logins: number };
    assignments: number;
    relocations: number;
    slotStatusChanges: number;
    capacityChanges: number;
  }>(name === "Audit log" ? "/audit-logs/summary" : "");
  const select = (label: string) => {
    change(label);
    apply("");
  };
  const report = name === "Reports";
  const picker =
    ctx.can("storage.read") &&
    ((name === "Assignments" && ctx.can("assignment.recommend")) ||
      (name === "Relocations" && ctx.can("relocation.create")));
  return (
    <>
      <Title
        title={name}
        hint={
          report
            ? "Review occupancy, movements and dispatch across all warehouses."
            : name === "Audit log"
              ? "Review account activity and changes to warehouse data."
              : name === "ERP sync"
                ? "Monitor synchronization attempts and errors."
                : "Review storage history across all warehouses."
        }
      >
        {picker && (
          <button
            className="primary"
            onClick={() =>
              ctx.visit(
                "Inventory",
                name === "Assignments" ? "RECEIVED" : "IN_STORAGE",
              )
            }
          >
            {name === "Assignments" ? "Assign storage" : "Relocate storage"}
            <ArrowRight />
          </button>
        )}
      </Title>
      {report && (
        <div className="switch">
          {["Occupancy", "Movements", "Dispatch"].map((s) => (
            <button key={s} aria-pressed={s === view} onClick={() => select(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {summary.data && (
        <Facts
          items={{
            Events: summary.data.totalLogs,
            Logins: summary.data.userActivity.logins,
            Assignments: summary.data.assignments,
            Relocations: summary.data.relocations,
            "Slot changes": summary.data.slotStatusChanges,
            "Capacity changes": summary.data.capacityChanges,
          }}
        />
      )}
      {view === "Occupancy" ? (
        <Directory<Occupancy>
          path="/reports/warehouse-occupancy"
          field=""
          localSearch={(r) => r.warehouseName + " " + r.warehouseCode}
          heads={[
            "Warehouse",
            "Zones",
            "Active slots",
            "Occupied",
            "Empty & open",
            "Blocked",
            "Occupancy",
          ]}
          cells={(r) => [
            <b>
              {r.warehouseName}
              <small>{r.warehouseCode}</small>
            </b>,
            r.totalZones,
            r.activeSlots,
            r.occupiedSlots,
            r.availableEmptySlots,
            r.blockedSlots,
            <span className="meter">
              <progress value={r.occupancyPercentage} max={100} />
              {r.occupancyPercentage}%
            </span>,
          ]}
        />
      ) : (
        <>
          <Filters
            key={view}
            dates={report || name === "Audit log"}
            apply={apply}
            kind={
              view === "Movements"
                ? "Movement"
                : name === "Audit log"
                  ? "Action"
                  : "Status"
            }
            choices={
              view === "Movements"
                ? [
                    "RECEIVED",
                    "ASSIGNED",
                    "RELOCATED",
                    "PICKED",
                    "DISPATCHED",
                    "ADJUSTED",
                  ]
                : view === "Dispatch"
                  ? statuses
                  : view === "ERP sync"
                    ? ["SUCCESS", "FAILED", "IN_PROGRESS"]
                    : view === "Audit log"
                      ? [
                          "CREATE",
                          "UPDATE",
                          "DELETE",
                          "LOGIN",
                          "LOGOUT",
                          "ASSIGN",
                          "RELOCATE",
                          "DISPATCH",
                          "PICK",
                          "SYNC",
                          "CAPACITY_CHANGE",
                          "SLOT_BLOCK",
                          "SLOT_UNBLOCK",
                          "ACTIVATE",
                          "DEACTIVATE",
                        ]
                      : view === "Assignments"
                        ? ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]
                        : []
            }
          >
            {name === "Audit log" && (
              <label>
                Entity type
                <input name="entityType" placeholder="e.g. SLOT" />
              </label>
            )}
            {["Assignments", "Relocations"].includes(name) && (
              <label>
                Storage unit ID
                <input
                  name="storageUnitId"
                  placeholder="From inventory details"
                  pattern="[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}"
                />
              </label>
            )}
          </Filters>
          <div key={view + query}>
            {view === "Dispatch" ? (
              <Directory<Dispatch>
                path={"/reports/dispatch-reconciliation?" + query}
                field="tasks"
                heads={[
                  "Picking list",
                  "Picked",
                  "Status",
                  "ERP reference",
                  "ERP status",
                  "Created",
                ]}
                cells={(r) => [
                  <button className="link" onClick={() => review(r)}>
                    {r.pickingCode}
                  </button>,
                  r.pickedPallets + " / " + r.totalPallets,
                  badge(r.status),
                  r.erpReference,
                  r.erpStatus,
                  date(r.createdAt),
                ]}
              />
            ) : view === "Audit log" ? (
              <Directory<Audit>
                path={"/audit-logs?" + query}
                field="logs"
                heads={["Action", "User", "Entity", "Description", "Time"]}
                cells={(r) => [
                  <button className="link" onClick={() => inspect(r)}>
                    {human(r.action)}
                  </button>,
                  r.user?.username,
                  r.entityType,
                  r.description,
                  date(r.createdAt),
                ]}
              />
            ) : view === "ERP sync" ? (
              <Directory<Sync>
                path={"/audit-logs/erp-sync?" + query}
                field="logs"
                heads={[
                  "Operation",
                  "Entity",
                  "Reference",
                  "Status",
                  "Started",
                  "Completed",
                  "Error",
                ]}
                cells={(r) => [
                  r.operation,
                  r.entityType,
                  r.reference,
                  badge(r.status),
                  date(r.startedAt),
                  date(r.completedAt),
                  r.errorMessage,
                ]}
              />
            ) : view === "Assignments" ? (
              <Directory<Assignment>
                path={"/assignments?" + query}
                field="records"
                heads={[
                  "Storage unit",
                  "Location",
                  "Status",
                  "Assigned",
                  "Notes",
                ]}
                cells={(r) => [
                  r.storageUnit?.externalRef,
                  place(r.slot),
                  badge(r.status),
                  date(r.assignedAt),
                  r.notes,
                ]}
              />
            ) : (
              <Directory<Move>
                path={
                  (report ? "/reports/movement-history?" : "/relocations?") +
                  query
                }
                field={report ? "movements" : "records"}
                heads={moveHeads}
                cells={moveCells}
              />
            )}
          </div>
        </>
      )}
      {audit && (
        <Window title={human(audit.action)} close={() => inspect(undefined)}>
          <p>{audit.description}</p>
          <Facts
            items={{
              User: audit.user?.username,
              Time: date(audit.createdAt),
              Entity: audit.entityType,
              Reference: audit.entityId,
              "IP address": audit.ipAddress,
            }}
          />
          <h3>Before</h3>
          <Changes value={audit.oldData} />
          <h3>After</h3>
          <Changes value={audit.newData} />
        </Window>
      )}
      {dispatch && (
        <Window title={dispatch.pickingCode} close={() => review(undefined)}>
          <Grid
            heads={["Pallet", "Requested", "Picked", "Status"]}
            rows={dispatch.items.map((i) => [
              i.palletCode,
              i.requestedQuantity,
              i.pickedQuantity,
              badge(i.status),
            ])}
          />
        </Window>
      )}
    </>
  );
}
