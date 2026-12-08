import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { politeGet } from "../http";

const BASE = "https://overwatch.blizzard.com/en-us/news/patch-notes/live";

export const RAW_DIR = join(import.meta.dirname, "..", "..", "data", "raw", "patchnotes");

/** The current month's page still changes: its cache is reused for this long. */
const CURRENT_MONTH_TTL_MS = 12 * 3600 * 1000;

export function monthUrl(month: string): string {
  return `${BASE}/${month.replace("-", "/")}/`;
}

/** "2026-06" … "2026-12", inclusive. */
export function monthRange(from: string, to: string): string[] {
  const months: string[] = [];
  let [y, m] = from.split("-").map(Number) as [number, number];
  const [ty, tm] = to.split("-").map(Number) as [number, number];
  while (y < ty || (y === ty && m <= tm)) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return months;
}

/** HTML of the official patch notes of one month ("YYYY-MM"), cached in data/raw/patchnotes/. */
export async function fetchMonth(month: string, opts: { refresh: boolean; now: Date }): Promise<string> {
  const file = join(RAW_DIR, `${month}.html`);
  const isCurrent = month === opts.now.toISOString().slice(0, 7);
  if (!opts.refresh) {
    try {
      const age = opts.now.getTime() - (await stat(file)).mtimeMs;
      if (!isCurrent || age < CURRENT_MONTH_TTL_MS) return await readFile(file, "utf8");
    } catch {
      // not cached yet
    }
  }
  const html = await (await politeGet(monthUrl(month))).text();
  await mkdir(RAW_DIR, { recursive: true });
  await writeFile(file, html);
  return html;
}
