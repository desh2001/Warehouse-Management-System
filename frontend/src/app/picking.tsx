import { useState } from "react";
import { Plus, ScanBarcode } from "lucide-react";
import {
  type Context,
  type Move,
  type Place,
  type Location,
  Title,
  Window,
  Facts,
  Directory,
  Filters,
  Grid,
  useData,
  useSave,
  values,
  human,
  badge,
  date,
  statuses,
  moveCells,
  moveHeads,
  locationName,
  place,
} from "./controls";
type Pallet = {
  id: string;
  palletCode: string;
  erpPalletId: string;
  itemId: string;
  orderRef: string;
  customerRef: string;
  status: string;
  quantity: number;
  weight: number;
  volume: number;
  containerId: string;
  currentLocation?: Location;
};
export function Tracking(ctx: Context) {
  const [code, set] = useState(ctx.code);
  const path = code ? "/tracking/pallets/" + encodeURIComponent(code) : "";
  const { data: p, feedback } = useData<Pallet>(path);
  return (
    <>
      <Title
        title="Pallet tracking"
        hint="Scan or enter a pallet code or ERP pallet ID to find its current location."
      />
      <form
        className="track"
        onSubmit={(e) => {
          e.preventDefault();
          set(values(e.currentTarget).code);
        }}
      >
        <label className="field">
          <ScanBarcode />
          <input
            name="code"
            aria-label="Pallet code"
            placeholder="Pallet code or ERP ID"
            autoFocus
            required
            maxLength={100}
            defaultValue={code}
          />
        </label>
        <button className="primary">Track pallet</button>
      </form>
      {feedback}
      {p && (
        <>
          <header>
            <h2>
              {p.palletCode} {badge(p.status)}
            </h2>
            {p.containerId &&
              ctx.can("picking.create") &&
              ctx.can("picking.read") && (
                <button
                  className="outline"
                  onClick={() => ctx.visit("Picking", p.containerId)}
                >
                  Create picking list
                </button>
              )}
          </header>
          <Facts
            items={{
              "Current location": p.currentLocation
                ? locationName(p.currentLocation)
                : "No active slot",
              Container: p.containerId,
              "ERP pallet": p.erpPalletId,
              Item: p.itemId,
              Order: p.orderRef,
              Customer: p.customerRef,
              Quantity: p.quantity,
              Weight: p.weight,
              Volume: p.volume,
            }}
          />
          <h2>Movement history</h2>
          <Directory<Move>
            key={path}
            path={path + "/movements"}
            field="movements"
            heads={moveHeads.slice(1)}
            cells={(m) => moveCells(m).slice(1)}
          />
        </>
      )}
    </>
  );
}
type Item = {
  id: string;
  palletCode: string;
  status: string;
  sourceSlot: Place;
  requestedQuantity: string;
  pickedQuantity: string;
  notes: string;
};
type Task = {
  id: string;
  pickingCode: string;
  status: string;
  createdAt: string;
  container: { containerNo: string };
  _count: { items: number };
  items: Item[];
};
export function Picking(ctx: Context) {
  const [query, filter] = useState(""),
    [mode, open] = useState(ctx.code ? "Create list" : ""),
    [id, select] = useState(""),
    [item, pick] = useState<Item>();
  const save = useSave(ctx.announce);
  const path = "/picking/" + id;
  const { data: task, feedback } = useData<Task>(id ? path : "", save.version);
  function show(s: string) {
    if (!save.busy) {
      save.clear();
      open(s);
    }
  }
  function close() {
    if (save.busy) return;
    if (mode === "Pick pallet" || mode === "Prepare dispatch")
      show("Picking list");
    else {
      show("");
      select("");
    }
  }
  return (
    <>
      <Title
        title="Picking"
        hint="Pick pallets by container and prepare completed lists for ERP reconciliation."
      >
        {ctx.can("picking.create") && (
          <button className="primary" onClick={() => show("Create list")}>
            <Plus />
            Create list
          </button>
        )}
      </Title>
      <Filters apply={filter} kind="Status" choices={statuses} />
      <Directory<Task>
        key={query}
        version={save.version}
        path={"/picking?" + query}
        field="tasks"
        heads={["Picking list", "Container", "Pallets", "Status", "Created"]}
        cells={(r) => [
          <button
            className="link"
            onClick={() => {
              select(r.id);
              show("Picking list");
            }}
          >
            {r.pickingCode}
          </button>,
          r.container?.containerNo,
          r._count.items,
          badge(r.status),
          date(r.createdAt),
        ]}
      />
      {mode && (
        <Window title={mode} close={close}>
          {mode === "Picking list" ? (
            feedback ||
            (task && (
              <>
                <h3>
                  {task.pickingCode} {badge(task.status)}
                </h3>
                <p>
                  Container {task.container.containerNo} ·{" "}
                  {task.items.filter((i) => i.status === "PICKED").length} of{" "}
                  {task.items.length} picked
                </p>
                <Grid
                  heads={["Pallet", "Source", "Quantity", "Status", "Action"]}
                  rows={task.items.map((i) => [
                    i.palletCode,
                    place(i.sourceSlot),
                    i.requestedQuantity,
                    badge(i.status),
                    ctx.can("picking.execute") &&
                    i.status === "PENDING" &&
                    ["DRAFT", "IN_PROGRESS"].includes(task.status) ? (
                      <button
                        className="link"
                        onClick={() => {
                          pick(i);
                          show("Pick pallet");
                        }}
                      >
                        Pick
                      </button>
                    ) : (
                      i.notes
                    ),
                  ])}
                />
                {ctx.can("picking.dispatch") && task.status === "PICKED" && (
                  <footer>
                    <button
                      className="primary"
                      onClick={() => show("Prepare dispatch")}
                    >
                      Prepare dispatch
                    </button>
                  </footer>
                )}
              </>
            ))
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = values(e.currentTarget);
                if (mode === "Create list")
                  save.send(
                    "/picking/containers",
                    "POST",
                    d,
                    "Picking list created.",
                    (r) => {
                      select((r as Task).id);
                      open("Picking list");
                    },
                  );
                else if (mode === "Pick pallet")
                  save.send(
                    path + "/items/" + item!.id + "/pick",
                    "PATCH",
                    d,
                    item!.palletCode + " picked.",
                    () => open("Picking list"),
                  );
                else
                  save.send(
                    path + "/prepare-dispatch",
                    "POST",
                    {},
                    "Dispatch reconciliation pending.",
                    () => open("Picking list"),
                  );
              }}
            >
              {mode === "Create list" ? (
                <>
                  <p>
                    Use the container ID from pallet tracking or inventory
                    details.
                  </p>
                  <label>
                    Container ID
                    <input
                      name="containerId"
                      required
                      defaultValue={ctx.code}
                      pattern="[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}"
                      title="Enter a valid container UUID"
                    />
                  </label>
                </>
              ) : mode === "Pick pallet" ? (
                <>
                  <Facts
                    items={{
                      Pallet: item?.palletCode,
                      Source: place(item?.sourceSlot),
                      Quantity: item?.requestedQuantity,
                    }}
                  />
                  <label>
                    Notes (optional)
                    <textarea name="notes" maxLength={500} />
                  </label>
                </>
              ) : (
                <p>
                  Mark {task?.pickingCode} as pending ERP dispatch
                  reconciliation?
                </p>
              )}
              {save.feedback}
              <footer>
                <button type="button" onClick={close}>
                  Cancel
                </button>
                <button className="primary" disabled={save.busy}>
                  {save.busy
                    ? "Saving…"
                    : mode === "Pick pallet"
                      ? "Confirm pick"
                      : mode}
                </button>
              </footer>
            </form>
          )}
        </Window>
      )}
    </>
  );
}
