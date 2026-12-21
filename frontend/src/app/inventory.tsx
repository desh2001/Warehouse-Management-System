import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "../lib/api-client";
import {
  type Context,
  type Move,
  type Unit,
  Title,
  Window,
  Facts,
  Directory,
  Filters,
  Grid,
  Pager,
  SearchBox,
  useData,
  useSave,
  values,
  human,
  badge,
  options,
  types,
  place,
  moveHeads,
  moveCells,
  pageOf,
} from "./controls";
import { type Slot, WarehouseChoice, ZoneChoice, useZones } from "./slots";
type Pallet = {
  id: string;
  palletNumber: string;
  itemName: string;
  itemCode: string;
  orderRef: string;
  customerRef: string;
  quantity: number;
  weight: number;
  volume: number;
};
export function Receiving(ctx: Context) {
  const [p, choose] = useState<Pallet>();
  const save = useSave(ctx.announce);
  return (
    <>
      <Title
        title="ERP pallets"
        hint="Register incoming pallets or refresh existing records from the ERP."
      />
      <Directory<Pallet>
        field=""
        path="/storage/erp-pallets"
        version={save.version}
        localSearch={(p) =>
          [
            p.palletNumber,
            p.itemCode,
            p.itemName,
            p.orderRef,
            p.customerRef,
          ].join(" ")
        }
        heads={[
          "Pallet",
          "Item",
          "Customer",
          "Order",
          "Quantity",
          "Weight",
          "Volume",
        ]}
        cells={(r) => [
          <button
            className="link"
            onClick={() => {
              choose(r);
              save.clear();
            }}
          >
            {r.palletNumber}
          </button>,
          r.itemName,
          r.customerRef,
          r.orderRef,
          r.quantity,
          r.weight,
          r.volume,
        ]}
      />
      {p && (
        <Window
          title={p.palletNumber}
          close={() => !save.busy && choose(undefined)}
        >
          <Facts
            items={{
              Item: p.itemName,
              Code: p.itemCode,
              Order: p.orderRef,
              Customer: p.customerRef,
              Quantity: p.quantity,
              Weight: p.weight,
              Volume: p.volume,
            }}
          />
          {ctx.can("storage.register") && (
            <>
              <p>
                Registration creates a storage unit or updates its ERP
                information.
              </p>
              {save.feedback}
              <footer>
                <button onClick={() => choose(undefined)} disabled={save.busy}>
                  Cancel
                </button>
                <button
                  disabled={save.busy}
                  className="primary"
                  onClick={() =>
                    save.send(
                      "/storage/erp-pallets/" +
                        encodeURIComponent(p.id) +
                        "/register",
                      "POST",
                      {},
                      p.palletNumber + " registered.",
                      () => choose(undefined),
                    )
                  }
                >
                  Register pallet
                </button>
              </footer>
            </>
          )}
        </Window>
      )}
    </>
  );
}
type Recommendation = {
  slotId: string;
  slotCode: string;
  slotName: string;
  warehouseName: string;
  zoneName: string;
  score: number;
  reason: string[];
  availableCapacity: Record<string, number>;
};
function Recommendations({
  unit,
  ctx,
  save,
  close,
}: {
  unit: Unit;
  ctx: Context;
  save: ReturnType<typeof useSave>;
  close: () => void;
}) {
  const [warehouse, set] = useState(""),
    [chosen, choose] = useState<Recommendation>();
  const { data, feedback } = useData<Recommendation[]>(
    "/assignments/recommend",
    ctx.sites.findIndex((s) => s.id === warehouse) + 1,
    async (path) =>
      (
        await api<Recommendation[]>(path, "POST", {
          storageUnitId: unit.id,
          warehouseId: warehouse || undefined,
        })
      ).data,
  );
  return (
    <>
      <label>
        Warehouse
        <select
          disabled={save.busy}
          value={warehouse}
          onChange={(e) => {
            set(e.target.value);
            choose(undefined);
            save.clear();
          }}
        >
          <option value="">All warehouses</option>
          {ctx.sites
            .filter((w) => w.isActive)
            .map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
        </select>
      </label>
      {feedback}
      {data && (
        <>
          {!data.length && (
            <p>
              No suitable slots. Check storage types and available capacity, or
              select another warehouse.
            </p>
          )}
          {!chosen ? (
            data.map((r) => (
              <div className="choice" key={r.slotId}>
                <header>
                  <b>
                    {r.warehouseName} / {r.zoneName} / {r.slotCode}
                  </b>
                  <span className="tag">Score {r.score}</span>
                </header>
                <small>
                  {r.slotName} · {r.reason.join(" · ")}
                </small>
                <p>
                  {Object.entries(r.availableCapacity)
                    .map(([k, v]) => human(k) + " available " + v)
                    .join(" · ")}
                </p>
                {ctx.can("assignment.confirm") && (
                  <button className="outline" onClick={() => choose(r)}>
                    Select {r.slotCode}
                  </button>
                )}
              </div>
            ))
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save.send(
                  "/assignments/confirm",
                  "POST",
                  {
                    storageUnitId: unit.id,
                    slotId: chosen.slotId,
                    quantity: 1,
                    ...values(e.currentTarget),
                  },
                  unit.externalRef + " assigned to " + chosen.slotCode + ".",
                  close,
                );
              }}
            >
              <Facts
                items={{
                  "Storage unit": unit.externalRef,
                  Destination: [
                    chosen.warehouseName,
                    chosen.zoneName,
                    chosen.slotCode,
                  ].join(" / "),
                  Units: 1,
                }}
              />
              <label>
                Notes (optional)
                <textarea name="notes" maxLength={500} />
              </label>
              {save.feedback}
              <footer>
                <button
                  type="button"
                  disabled={save.busy}
                  onClick={() => {
                    choose(undefined);
                    save.clear();
                  }}
                >
                  Back
                </button>
                <button disabled={save.busy} className="primary">
                  Confirm assignment
                </button>
              </footer>
            </form>
          )}
        </>
      )}
    </>
  );
}
function Relocate({
  unit,
  ctx,
  save,
  close,
}: {
  unit: Unit;
  ctx: Context;
  save: ReturnType<typeof useSave>;
  close: () => void;
}) {
  const [warehouse, set] = useState(""),
    [zone, select] = useState(""),
    [slot, choose] = useState<Slot>(),
    [page, go] = useState(1),
    [term, search] = useState("");
  const zones = useZones(warehouse);
  const slots = useData(
    zone
      ? "/zones/" +
          zone +
          "/slots?isActive=true&isBlocked=false&limit=8&page=" +
          page +
          "&search=" +
          encodeURIComponent(term)
      : "",
    0,
    (path) => pageOf<Slot>(path, "items"),
  );
  const check = useData<{ compatible: boolean }>(
    slot ? "/storage/slots/" + slot.id + "/compatibility/" + unit.id : "",
  );
  function reset() {
    choose(undefined);
    go(1);
    search("");
    save.clear();
  }
  return (
    <>
      <p>Current location · {place(unit.contents[0]?.slot)}</p>
      {!slot ? (
        <>
          <WarehouseChoice
            ctx={ctx}
            id={warehouse}
            set={(id) => {
              set(id);
              select("");
              reset();
            }}
          />
          {zones.feedback}
          {zones.data && (
            <ZoneChoice
              zones={zones.data.filter((z) => z.isActive)}
              id={zone}
              set={(id) => {
                select(id);
                reset();
              }}
            />
          )}
          {zone && (
            <SearchBox
              key={zone}
              hint="Search destination slots"
              submit={(s) => {
                search(s);
                go(1);
              }}
            />
          )}
          {slots.feedback}
          {slots.data && (
            <>
              <Grid
                heads={["Slot", "Type", "Destination"]}
                rows={slots.data.rows.map((r) => [
                  r.code + " · " + r.name,
                  human(r.storageType),
                  <button
                    className="link"
                    disabled={unit.contents.some((c) => c.slot.id === r.id)}
                    onClick={() => choose(r)}
                  >
                    Select
                  </button>,
                ])}
              />
              <Pager info={slots.data.pagination} go={go} />
            </>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!check.data?.compatible) return;
            save.send(
              "/relocations",
              "POST",
              {
                storageUnitId: unit.id,
                destinationSlotId: slot.id,
                ...values(e.currentTarget),
              },
              unit.externalRef + " moved to " + slot.code + ".",
              close,
            );
          }}
        >
          <p>
            Move to{" "}
            <b>
              {ctx.sites.find((s) => s.id === warehouse)?.name} /{" "}
              {zones.data?.find((z) => z.id === zone)?.name} / {slot.code}
            </b>
          </p>
          {check.feedback}
          <label>
            Reason
            <input required minLength={3} maxLength={500} name="reason" />
          </label>
          <label>
            Notes (optional)
            <textarea name="notes" maxLength={1000} />
          </label>
          {save.feedback}
          <footer>
            <button type="button" disabled={save.busy} onClick={reset}>
              Back
            </button>
            <button
              disabled={!check.data?.compatible || save.busy}
              className="primary"
            >
              Confirm move
            </button>
          </footer>
        </form>
      )}
    </>
  );
}
export function Inventory(ctx: Context) {
  const initial = ["IN_STORAGE", "RECEIVED"].includes(ctx.code) ? ctx.code : "";
  const lookup = ctx.code.startsWith("find:") ? ctx.code.slice(5) : "";
  const [query, filter] = useState(
      initial
        ? "status=" + initial
        : lookup
          ? "search=" + encodeURIComponent(lookup)
          : "",
    ),
    [mode, open] = useState(""),
    [unit, select] = useState<Unit>();
  const save = useSave(ctx.announce);
  const close = () => {
    open("");
    select(undefined);
    save.clear();
  };
  const show = (name: string, u: Unit) => {
    save.clear();
    open(name);
    select(u);
  };
  const details = useData<Unit>(
    unit && mode === "Storage details" ? "/storage/" + unit.id : "",
  );
  const history = useData<{ movements: Move[] }>(
    unit && mode === "Storage details" && ctx.can("storage.tracking.read")
      ? "/storage/" + unit.id + "/tracking"
      : "",
  );
  const action = (r: Unit) =>
    r.status === "RECEIVED" &&
    !r.contents.length &&
    ctx.can("assignment.recommend") ? (
      <button className="link" onClick={() => show("Assign", r)}>
        Assign
      </button>
    ) : r.status === "IN_STORAGE" &&
      r.contents.length &&
      ctx.can("relocation.create") &&
      ctx.can("slot.read") &&
      ctx.can("zone.read") ? (
      <button className="link" onClick={() => show("Relocate", r)}>
        Relocate
      </button>
    ) : null;
  return (
    <>
      <Title
        title="Inventory"
        hint="Find storage units by reference, item, customer or order."
      >
        {ctx.can("storage.erp.read") && (
          <button className="primary" onClick={() => ctx.visit("ERP pallets")}>
            Receive pallets
            <ArrowRight />
          </button>
        )}
      </Title>
      <Filters kind="" choices={[]} apply={filter}>
        <label>
          Search
          <input
            name="search"
            type="search"
            defaultValue={lookup}
            placeholder="Reference, item, customer…"
          />
        </label>
        <label>
          Type
          <select name="storageType">
            <option value="">All</option>
            {options(types)}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={initial}>
            <option value="">All</option>
            {options([
              "RECEIVED",
              "IN_STORAGE",
              "RESERVED",
              "PICKED",
              "DISPATCHED",
              "DAMAGED",
              "BLOCKED",
            ])}
          </select>
        </label>
      </Filters>
      <Directory<Unit>
        key={query}
        version={save.version}
        path={"/storage?" + query}
        field="records"
        heads={[
          "Reference",
          "Type",
          "Quantity",
          "Location",
          "Order",
          "Status",
          "Action",
        ]}
        cells={(r) => [
          <button className="link" onClick={() => show("Storage details", r)}>
            {r.externalRef}
          </button>,
          human(r.storageType),
          r.quantity,
          place(r.contents[0]?.slot),
          r.erpOrderRef,
          badge(r.status),
          action(r),
        ]}
      />
      {unit && (
        <Window
          title={mode + " · " + unit.externalRef}
          close={() => !save.busy && close()}
        >
          {mode === "Assign" ? (
            <Recommendations {...{ unit, ctx, save, close }} />
          ) : mode === "Relocate" ? (
            <Relocate {...{ unit, ctx, save, close }} />
          ) : (
            <>
              {details.feedback}
              <Facts
                items={{
                  Status: badge(unit.status),
                  Location: place(unit.contents[0]?.slot),
                  Customer: unit.customerRef,
                  Order: unit.erpOrderRef,
                  Quantity: unit.quantity,
                  Weight: unit.weight,
                  Volume: unit.volume,
                  Item: unit.erpItemId,
                  "Container number": details.data?.container?.containerNo,
                  "Container ID": unit.containerId,
                  "Storage unit ID": unit.id,
                }}
              />
              {history.feedback}
              {history.data && (
                <Grid
                  heads={moveHeads.slice(1)}
                  rows={history.data.movements.map((m) =>
                    moveCells(m).slice(1),
                  )}
                />
              )}
              <footer>
                {ctx.can("tracking.read") && (
                  <button
                    className="outline"
                    onClick={() =>
                      ctx.visit("Pallet tracking", unit.externalRef)
                    }
                  >
                    Track
                  </button>
                )}
                {unit.containerId &&
                  ctx.can("picking.create") &&
                  ctx.can("picking.read") && (
                    <button
                      className="outline"
                      onClick={() => ctx.visit("Picking", unit.containerId)}
                    >
                      Create picking list
                    </button>
                  )}
                {action(unit)}
              </footer>
            </>
          )}
        </Window>
      )}
    </>
  );
}
