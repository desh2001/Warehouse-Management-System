import { useState } from "react";
import { Plus } from "lucide-react";
import {
  type Context,
  type Unit,
  type Place,
  Title,
  Window,
  Facts,
  Directory,
  Filters,
  Grid,
  useData,
  useSave,
  types,
  options,
  values,
  human,
  badge,
} from "./controls";
import { list, type Site } from "../lib/api-client";
export type Slot = Place & {
  isActive: boolean;
  isBlocked: boolean;
  description: string;
  storageType: string;
  capacityRules: { unit: string; maxValue: string }[];
  _count: { contents: number };
};
type Usage = {
  summary: { storageUnitCount: number };
  capacity: {
    unit: string;
    used: number;
    capacity: number;
    available: number;
  }[];
};
export function useZones(warehouse: string) {
  return useData<Site[]>(
    warehouse ? "/warehouses/" + warehouse + "/zones" : "",
    0,
    list,
  );
}
export function WarehouseChoice({
  ctx,
  id,
  set,
}: {
  ctx: Context;
  id: string;
  set: (id: string) => void;
}) {
  return (
    <label>
      Warehouse
      <select required value={id} onChange={(e) => set(e.target.value)}>
        <option value="">Select warehouse</option>
        {ctx.sites
          .filter((s) => s.isActive)
          .map((s) => (
            <option value={s.id} key={s.id}>
              {s.name} · {s.code}
            </option>
          ))}
      </select>
    </label>
  );
}
export function ZoneChoice({
  zones,
  id,
  set,
}: {
  zones: Site[];
  id: string;
  set: (id: string) => void;
}) {
  return (
    <label>
      Zone
      <select required value={id} onChange={(e) => set(e.target.value)}>
        <option value="">Select zone</option>
        {zones.map((s) => (
          <option value={s.id} key={s.id}>
            {s.name} · {s.code}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Slots(ctx: Context) {
  const [zoneId, choose] = useState(ctx.code),
    [query, apply] = useState(""),
    [slot, select] = useState<Slot>(),
    [mode, open] = useState("");
  const warehouse = ctx.scope || ctx.sites[0]?.id || "";
  const zones = useZones(warehouse);
  const zone = zones.data?.find((z) => z.id === zoneId) || zones.data?.[0];
  const save = useSave(ctx.announce);
  const path = "/slots/" + slot?.id;
  const usage = useData<Usage>(
    mode === "Details" ? path + "/occupancy" : "",
    save.version,
  );
  const contents = useData<{
    contents: { storageUnit: Unit; quantity: string }[];
  }>(
    mode === "Details" && ctx.can("storage.read")
      ? "/storage/slots/" + slot?.id + "/contents"
      : "",
    save.version,
  );
  function show(s: string, r?: Slot) {
    if (save.busy) return;
    save.clear();
    open(s);
    select(r);
  }
  const close = () => show("");
  const block = slot?.isBlocked ? "Unblock" : "Block";
  return (
    <>
      <Title
        title="Slots"
        hint="Manage storage positions and capacity by zone."
      >
        {ctx.can("slot.create") && (
          <button
            className="primary"
            disabled={
              !zone?.isActive ||
              !ctx.sites.find((s) => s.id === warehouse)?.isActive
            }
            onClick={() => show("Add")}
          >
            <Plus />
            Add slot
          </button>
        )}
      </Title>
      {zones.feedback}
      {!warehouse ? (
        <p>Create a warehouse first.</p>
      ) : zones.data && !zone ? (
        <p>
          No zones in this warehouse.{" "}
          <button className="link" onClick={() => ctx.visit("Zones")}>
            Manage zones
          </button>
        </p>
      ) : (
        zone && (
          <>
            <div className="filters">
              <label>
                Warehouse
                <select
                  value={warehouse}
                  onChange={(e) => ctx.visit("Slots", "", e.target.value)}
                >
                  {ctx.sites.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <ZoneChoice zones={zones.data || []} id={zone.id} set={choose} />
            </div>
            <Filters apply={apply} kind="" choices={[]}>
              <label>
                Code or name
                <input name="search" type="search" />
              </label>
              <label>
                Type
                <select name="storageType">
                  <option value="">All</option>
                  {options(types)}
                </select>
              </label>
              <label>
                Access
                <select name="isBlocked">
                  <option value="">All</option>
                  <option value="false">Open</option>
                  <option value="true">Blocked</option>
                </select>
              </label>
            </Filters>
            <Directory<Slot>
              key={zone.id + query}
              version={save.version}
              path={"/zones/" + zone.id + "/slots?" + query}
              field="items"
              heads={[
                "Slot",
                "Type",
                "Storage units",
                "Limits",
                "Status",
                "Access",
              ]}
              cells={(r) => [
                <button className="link" onClick={() => show("Details", r)}>
                  {r.code} · {r.name}
                </button>,
                human(r.storageType),
                r._count.contents,
                r.capacityRules
                  .map((c) => human(c.unit) + " " + c.maxValue)
                  .join(" · ") || "No limits",
                badge(r.isActive ? "ACTIVE" : "INACTIVE"),
                badge(r.isBlocked ? "BLOCKED" : "OPEN"),
              ]}
            />
            {mode && (
              <Window
                title={mode + " · " + (slot?.code || zone.name)}
                close={close}
              >
                {mode === "Details" && slot ? (
                  <>
                    <p>
                      {slot.name} · {human(slot.storageType)}
                    </p>
                    <p>{slot.description}</p>
                    {usage.feedback}
                    {usage.data && (
                      <>
                        <h3>Capacity</h3>
                        <Grid
                          heads={["Unit", "Used", "Maximum", "Available"]}
                          rows={usage.data.capacity.map((c) => [
                            human(c.unit),
                            c.used,
                            c.capacity,
                            c.available,
                          ])}
                          empty="No capacity rules configured."
                        />
                      </>
                    )}
                    {contents.feedback}
                    {contents.data && (
                      <>
                        <h3>Current contents</h3>
                        <Grid
                          heads={["Reference", "Type", "Quantity"]}
                          rows={contents.data.contents.map((c) => [
                            c.storageUnit.externalRef,
                            human(c.storageUnit.storageType),
                            c.quantity,
                          ])}
                          empty="This slot is empty."
                        />
                      </>
                    )}
                    <footer>
                      {ctx.can("slot." + block.toLowerCase()) && (
                        <button
                          className="outline"
                          onClick={() => show(block, slot)}
                        >
                          {block}
                        </button>
                      )}
                      {ctx.can("slot.capacity.update") && (
                        <button
                          className="outline"
                          onClick={() => show("Capacity", slot)}
                        >
                          Set capacity
                        </button>
                      )}
                      {ctx.can("slot.update") && (
                        <button
                          className="primary"
                          onClick={() => show("Edit", slot)}
                        >
                          Edit slot
                        </button>
                      )}
                    </footer>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = e.currentTarget,
                        d = values(f);
                      if (mode === "Capacity") {
                        const rules = ["COUNT", "WEIGHT", "VOLUME"]
                          .filter((k) => d[k])
                          .map((unit) => ({ unit, maxValue: Number(d[unit]) }));
                        if (
                          slot?.capacityRules.some((r) => !d[r.unit]) &&
                          !confirm(
                            "Remove the cleared capacity limits for " +
                              slot.code +
                              "?",
                          )
                        )
                          return;
                        save.send(
                          path + "/capacity",
                          "PUT",
                          { rules },
                          "Capacity updated.",
                          close,
                        );
                      } else if (mode === block)
                        save.send(
                          path + "/" + block.toLowerCase(),
                          "PATCH",
                          {},
                          "Slot " + block.toLowerCase() + "ed.",
                          close,
                        );
                      else
                        save.send(
                          slot ? path : "/zones/" + zone.id + "/slots",
                          slot ? "PUT" : "POST",
                          {
                            code: d.code,
                            name: d.name,
                            storageType: d.storageType,
                            description: d.description,
                            ...(slot ? { isActive: !!d.active } : {}),
                          },
                          "Slot " + d.code + " saved.",
                          close,
                        );
                    }}
                  >
                    {mode === "Capacity" ? (
                      <>
                        <p>
                          Set positive limits. Leaving a field blank removes its
                          limit.
                        </p>
                        {["COUNT", "WEIGHT", "VOLUME"].map((unit) => (
                          <label key={unit}>
                            {human(unit)}
                            <input
                              name={unit}
                              type="number"
                              min={unit === "COUNT" ? 1 : 0.001}
                              step={unit === "COUNT" ? 1 : 0.001}
                              defaultValue={
                                slot?.capacityRules.find((r) => r.unit === unit)
                                  ?.maxValue
                              }
                            />
                          </label>
                        ))}
                      </>
                    ) : mode === block ? (
                      <p>
                        {block} {slot?.name} for new storage assignments?
                      </p>
                    ) : (
                      <>
                        <label>
                          Slot code
                          <input
                            name="code"
                            required
                            minLength={2}
                            maxLength={50}
                            defaultValue={slot?.code}
                          />
                        </label>
                        <label>
                          Name
                          <input
                            name="name"
                            required
                            minLength={2}
                            maxLength={150}
                            defaultValue={slot?.name}
                          />
                        </label>
                        <label>
                          Storage type
                          <select
                            name="storageType"
                            defaultValue={slot?.storageType}
                          >
                            {options(types)}
                          </select>
                        </label>
                        <label>
                          Description (optional)
                          <textarea
                            maxLength={500}
                            name="description"
                            defaultValue={slot?.description || ""}
                          />
                        </label>
                        {slot && (
                          <>
                            <label className="check">
                              <input
                                type="checkbox"
                                name="active"
                                defaultChecked={slot.isActive}
                              />
                              Active
                            </label>
                          </>
                        )}
                      </>
                    )}
                    {save.feedback}
                    <footer>
                      <button
                        type="button"
                        disabled={save.busy}
                        onClick={() => show(slot ? "Details" : "", slot)}
                      >
                        Cancel
                      </button>
                      <button disabled={save.busy} className="primary">
                        {save.busy
                          ? "Saving…"
                          : mode === block
                            ? block + " slot"
                            : "Save changes"}
                      </button>
                    </footer>
                  </form>
                )}
              </Window>
            )}
          </>
        )
      )}
    </>
  );
}
