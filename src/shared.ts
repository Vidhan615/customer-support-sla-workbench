export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
export function record(value: unknown): Record<string, unknown> {
  ensure(
    value !== null && typeof value === "object" && !Array.isArray(value),
    "Expected an object",
  );
  return value as Record<string, unknown>;
}
export function keys(value: Record<string, unknown>, allowed: string[]) {
  ensure(
    Object.keys(value).every((k) => allowed.includes(k)),
    "Unknown input field",
  );
}
export function text(value: unknown, label: string, max = 120): string {
  ensure(
    typeof value === "string" &&
      value.trim().length > 0 &&
      value.trim().length <= max,
    `${label} must have 1–${max} characters`,
  );
  return value.trim();
}
export function integer(
  value: unknown,
  label: string,
  min = 1,
  max = 1_000_000,
): number {
  ensure(
    typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value >= min &&
      value <= max,
    `${label} must be a whole number from ${min} to ${max}`,
  );
  return value;
}
export function instant(value: unknown): string {
  ensure(
    typeof value === "string" &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString() === value,
    "Use a valid UTC ISO timestamp",
  );
  ensure(
    value >= "2020-01-01T00:00:00.000Z" && value <= "2035-12-31T23:59:59.999Z",
    "Timestamp is outside this demo’s supported range",
  );
  return value;
}
export const hours = (start: string, end: string) =>
  (Date.parse(end) - Date.parse(start)) / 3_600_000;
export const addHours = (at: string, n: number) =>
  new Date(Date.parse(at) + n * 3_600_000).toISOString();
export const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
export const number = (n: number, decimals = 0) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: decimals }).format(n);
export const percent = (numerator: number, denominator: number) =>
  denominator ? `${((numerator / denominator) * 100).toFixed(1)}%` : "—";
export const label = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
export const date = (at: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(at));
export const datetime = (at: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
    hour12: true,
  }).format(new Date(at));
export function csv(headers: string[], rows: unknown[][]): string {
  const cell = (raw: unknown) => {
    let value = raw == null ? "" : String(raw);
    if (typeof raw === "string" && /^\s*[=+@\-\t\r]/.test(value))
      value = "'" + value;
    return '"' + value.replaceAll('"', '""') + '"';
  };
  return (
    [headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") +
    "\r\n"
  );
}
export function download(
  name: string,
  content: string,
  type = "text/csv;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export type Backup<C> = {
  schema: 1;
  domain: string;
  revision: number;
  commands: C[];
};
export function parseBackup<S, C>(
  raw: string,
  domain: string,
  seed: () => S,
  parse: (value: unknown) => C,
  apply: (state: S, command: C) => S,
): { commands: C[]; state: S } {
  ensure(
    new TextEncoder().encode(raw).byteLength <= 1_000_000,
    "Workspace backup exceeds 1 MB",
  );
  const input = record(JSON.parse(raw));
  keys(input, ["schema", "domain", "revision", "commands"]);
  ensure(
    input.schema === 1 && input.domain === domain,
    "This backup belongs to a different project or schema",
  );
  integer(input.revision, "Revision", 0);
  ensure(
    Array.isArray(input.commands) && input.commands.length <= 1000,
    "Workspace supports at most 1,000 recorded actions",
  );
  const commands = input.commands.map(parse);
  return { commands, state: commands.reduce(apply, seed()) };
}
