import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type FormEvent,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Inbox,
  Search,
} from "lucide-react";
import { api, type Site } from "../lib/api-client";
export type Context = {
  can: (permission: string) => boolean;
  sites: Site[];
  scope: string;
  visit: (name: string, code?: string, warehouse?: string) => void;
  announce: (message: string) => void;
  code: string;
};
export type Place = {
  id: string;
  code: string;
  name: string;
  zone?: { code: string; warehouse?: { code: string } };
};
export type Unit = {
  id: string;
  externalRef: string;
  erpPalletId: string;
  erpItemId: string;
  customerRef: string;
  erpOrderRef: string;
  storageType: string;
  quantity: string;
  weight: string;
  volume: string;
  status: string;
  containerId?: string;
  container?: { containerNo: string };
  contents: { slot: Place }[];
};
export type Move = {
  id: string;
  movementType: string;
  storageUnit?: Unit;
  fromSlot?: Place;
  toSlot?: Place;
  movedAt: string;
  notes?: string;
  reference?: string;
  from?: Location;
  to?: Location;
};
export type Location = {
  warehouse: string;
  zone: string;
  slot: string;
  slotCode: string;
};
export const place = (s?: Place) =>
  s
    ? [s.zone?.warehouse?.code, s.zone?.code, s.code]
        .filter(Boolean)
        .join(" / ")
    : "—";
export const locationName = (s?: Location) =>
  s ? [s.warehouse, s.zone, s.slotCode || s.slot].join(" / ") : "—";
export const date = (s?: string) =>
  s
    ? new Date(s).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
export const human = (s: string) =>
  s ? s[0] + s.slice(1).toLowerCase().replaceAll("_", " ") : "—";
export const types = ["PALLET", "BOX", "GENERAL", "MIXED", "CUSTOM"];
export const statuses = [
  "DRAFT",
  "IN_PROGRESS",
  "PICKED",
  "DISPATCH_PENDING",
  "DISPATCHED",
  "CANCELLED",
];
export const options = (items: string[]) =>
  items.map((x) => (
    <option key={x} value={x}>
      {human(x)}
    </option>
  ));
export const badge = (s: string) => (
  <span className={"tag " + s}>{human(s)}</span>
);
export const values = (form: HTMLFormElement) =>
  Object.fromEntries(
    [...new FormData(form)].map(([k, v]) => [k, String(v).trim()]),
  );
export const params = (filters: Record<string, string>) =>
  new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
type Pagination = { page: number; total: number; totalPages: number };
export type Page<T> = { rows: T[]; pagination?: Pagination };
export async function get<T>(path: string): Promise<T> {
  const response = await api<T>(path);
  return response.data ?? (response as T);
}
export async function pageOf<T>(path: string, key: string): Promise<Page<T>> {
  const res = await get<Record<string, T[]> & { pagination?: Pagination }>(
    path,
  );
  const rows = Array.isArray(res) ? res : res[key];
  if (!Array.isArray(rows))
    throw Error("Unexpected list format. Please refresh.");
  return { rows, pagination: res.pagination };
}
export function useData<T>(
  path: string,
  version = 0,
  fetcher: (path: string) => Promise<T> = get,
) {
  const [tick, retry] = useState(0);
  const key = JSON.stringify([path, version, tick]);
  const [state, set] = useState<{ key: string; data?: T; error?: string }>({
    key: "",
  });
  useEffect(() => {
    if (!path) return;
    let live = true;
    fetcher(path)
      .then((data) => {
        if (live) set({ key, data });
      })
      .catch((e) => {
        if (live) set({ key, error: e.message });
      });
    return () => {
      live = false;
    };
  }, [key]);
  const current = state.key === key ? state : undefined;
  const feedback = !path ? null : current?.error ? (
    <div className="empty" role="alert">
      {current.error}
      <button onClick={() => retry(tick + 1)}>Try again</button>
    </div>
  ) : !current ? (
    <div className="empty" role="status">
      Loading…
    </div>
  ) : null;
  return { data: current?.data, feedback };
}
export function Title({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children?: ReactNode;
}) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        <p>{hint}</p>
      </div>
      {children}
    </header>
  );
}
export function Window({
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
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="work"
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Facts({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl>
      {Object.entries(items).map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value || value === 0 ? value : "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function useSave(announce: Context["announce"]) {
  const [busy, set] = useState(false),
    [error, fail] = useState(""),
    [version, bump] = useState(0);
  async function send(
    path: string,
    method: string,
    body: unknown,
    message: string,
    done: (result: unknown) => void,
  ) {
    if (busy) return;
    set(true);
    fail("");
    try {
      const response = await api(path, method, body);
      announce(message);
      bump((v) => v + 1);
      done(response.data);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      set(false);
    }
  }
  return {
    busy,
    version,
    send,
    clear: () => fail(""),
    feedback: <div role="alert">{error}</div>,
  };
}
export function Pager({
  info,
  go,
}: {
  info?: Pagination;
  go: (page: number) => void;
}) {
  return info ? (
    <footer>
      <span role="status">{info.total} records</span>
      <button
        aria-label="Previous page"
        disabled={info.page <= 1}
        onClick={() => go(info.page - 1)}
      >
        <ChevronLeft />
      </button>
      {info.page} / {Math.max(1, info.totalPages)}
      <button
        aria-label="Next page"
        disabled={info.page >= info.totalPages}
        onClick={() => go(info.page + 1)}
      >
        <ChevronRight />
      </button>
    </footer>
  ) : null;
}
export function Grid({
  heads,
  rows,
  empty = "No records yet.",
}: {
  heads: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  return rows.length ? (
    <div
      className="scroll"
      tabIndex={0}
      role="region"
      aria-label={heads.join(", ")}
    >
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((cell, j) => (
                <td key={j}>{cell ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">
      <Inbox />
      {empty}
    </div>
  );
}
export function Refresh({ click }: { click: () => void }) {
  return (
    <button
      className="outline"
      title="Refresh"
      aria-label="Refresh"
      onClick={click}
    >
      <RefreshCw />
    </button>
  );
}
export function SearchBox({
  hint,
  submit,
  initial = "",
}: {
  hint: string;
  submit: (s: string) => void;
  initial?: string;
}) {
  return (
    <form
      className="inline"
      onSubmit={(e) => {
        e.preventDefault();
        submit(values(e.currentTarget).search);
      }}
    >
      <input
        name="search"
        aria-label={hint}
        placeholder={hint}
        defaultValue={initial}
        type="search"
        onChange={(e) => {
          if (!e.target.value) submit("");
        }}
      />
      <button aria-label="Search records" className="outline">
        <Search />
      </button>
    </form>
  );
}
export function Directory<T>({
  path,
  field,
  heads,
  cells,
  children,
  version = 0,
  empty,
  localSearch,
}: {
  path: string;
  field: string;
  heads: string[];
  cells: (row: T) => ReactNode[];
  children?: ReactNode;
  version?: number;
  empty?: string;
  localSearch?: (row: T) => string;
}) {
  const [page, go] = useState(1),
    [tick, refresh] = useState(0),
    [term, search] = useState("");
  const { data, feedback } = useData<Page<T>>(
    path + (path.includes("?") ? "&" : "?") + "page=" + page + "&limit=15",
    version + tick,
    (p) => pageOf(p, field),
  );
  const rows =
    data?.rows.filter(
      (r) =>
        !localSearch ||
        localSearch(r).toLowerCase().includes(term.toLowerCase()),
    ) || [];
  const local = !data?.pagination;
  return (
    <section className="panel">
      <div className="tools">
        {children}
        {localSearch && (
          <SearchBox
            hint="Search records"
            submit={(s) => {
              search(s);
              go(1);
            }}
          />
        )}
        <Refresh
          click={() => {
            go(1);
            refresh(tick + 1);
          }}
        />
      </div>
      {feedback || (
        <>
          <Grid
            heads={heads}
            rows={(local ? rows.slice((page - 1) * 15, page * 15) : rows).map(
              cells,
            )}
            empty={
              term ? "No matches. Clear your search to see all records." : empty
            }
          />
          <Pager
            info={
              data?.pagination || {
                page,
                total: rows.length,
                totalPages: Math.ceil(rows.length / 15),
              }
            }
            go={go}
          />
        </>
      )}
    </section>
  );
}
export const moveHeads = [
  "Storage unit",
  "Movement",
  "From",
  "To",
  "Time",
  "Notes",
];
export function moveCells(m: Move) {
  return [
    m.storageUnit?.externalRef,
    badge(m.movementType),
    m.from ? locationName(m.from) : place(m.fromSlot),
    m.to ? locationName(m.to) : place(m.toSlot),
    date(m.movedAt),
    m.notes || m.reference,
  ];
}
export function Filters({
  kind,
  choices,
  dates,
  apply,
  children,
}: {
  kind: string;
  choices: string[];
  dates?: boolean;
  apply: (s: string) => void;
  children?: ReactNode;
}) {
  const [error, fail] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = values(e.currentTarget);
    if (data.from && data.to && data.from > data.to) {
      fail("Choose an end date on or after the start date.");
      return;
    }
    if (data.from) data.from = new Date(data.from + "T00:00:00").toISOString();
    if (data.to) data.to = new Date(data.to + "T23:59:59.999").toISOString();
    fail("");
    apply(params(data));
  }
  return (
    <form
      className="filters"
      onSubmit={submit}
      onReset={(e) => {
        e.preventDefault();
        for (const field of e.currentTarget.elements)
          if (
            field instanceof HTMLSelectElement ||
            field instanceof HTMLInputElement
          )
            field.value = "";
        fail("");
        apply("");
      }}
    >
      {children}
      {choices.length > 0 && (
        <label>
          {kind}
          <select
            name={kind === "Movement" ? "movementType" : kind.toLowerCase()}
          >
            <option value="">All</option>
            {options(choices)}
          </select>
        </label>
      )}
      {dates && (
        <>
          <label>
            From
            <input type="date" name="from" />
          </label>
          <label>
            Through
            <input type="date" name="to" />
          </label>
        </>
      )}
      <button className="outline">Apply</button>
      <button type="reset">Clear</button>
      <div role="alert">{error}</div>
    </form>
  );
}
