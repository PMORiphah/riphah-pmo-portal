// A row as JSON for the database. Postgres refuses a whole row for half a symbol (an emoji cut in the middle by a length limit) or a NUL character from a
// damaged file, and a reading that is paid for would be lost, and paid for again at the next try. Half a symbol becomes "�", NUL goes.
// deno-lint-ignore no-explicit-any
export const toDb = (row: unknown): string => JSON.stringify(row, (_key, v) => typeof v === "string" ? (v as any).toWellFormed().replaceAll("\u0000", "") : v);
