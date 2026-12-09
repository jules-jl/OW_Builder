import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { politeGet } from "../http";

const API = "https://overwatch.fandom.com/api.php";

export const RAW_DIR = join(import.meta.dirname, "..", "..", "data", "raw", "wiki");

export interface CachedPage {
  title: string;
  revid: number;
  fetchedAt: string;
  wikitext: string;
}

export interface ClientOptions {
  /** Ignore the cache and fetch again from the wiki. */
  refresh: boolean;
}

async function apiGet(params: Record<string, string>): Promise<unknown> {
  const url = `${API}?${new URLSearchParams({ ...params, format: "json", formatversion: "2" })}`;
  const res = await politeGet(url);
  const json = (await res.json()) as { error?: { info: string } };
  if (json.error) throw new Error(`Wiki API error: ${json.error.info} (${url})`);
  return json;
}

function cacheFile(name: string): string {
  return join(RAW_DIR, `${name.replace(/[^\w.-]+/g, "_")}.json`);
}

async function cached<T>(name: string, opts: ClientOptions, fetcher: () => Promise<T>): Promise<T> {
  const file = cacheFile(name);
  if (!opts.refresh) {
    try {
      return JSON.parse(await readFile(file, "utf8")) as T;
    } catch {
      // not cached yet
    }
  }
  const value = await fetcher();
  await mkdir(RAW_DIR, { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + "\n");
  return value;
}

/** Titles of every page in a wiki category. */
export function listCategory(category: string, opts: ClientOptions): Promise<string[]> {
  return cached(`category_${category}`, opts, async () => {
    const titles: string[] = [];
    let cont: Record<string, string> = {};
    for (;;) {
      const json = (await apiGet({
        action: "query",
        list: "categorymembers",
        cmtitle: `Category:${category}`,
        cmlimit: "500",
        ...cont,
      })) as { query: { categorymembers: { title: string }[] }; continue?: Record<string, string> };
      titles.push(...json.query.categorymembers.map((m) => m.title));
      if (!json.continue) break;
      cont = json.continue;
    }
    return titles.sort();
  });
}

/** Titles of the main-namespace pages that use a template. */
export function listEmbeddedIn(template: string, opts: ClientOptions): Promise<string[]> {
  return cached(`embeddedin_${template}`, opts, async () => {
    const titles: string[] = [];
    let cont: Record<string, string> = {};
    for (;;) {
      const json = (await apiGet({
        action: "query",
        list: "embeddedin",
        eititle: `Template:${template}`,
        einamespace: "0",
        eilimit: "500",
        ...cont,
      })) as { query: { embeddedin: { title: string }[] }; continue?: Record<string, string> };
      titles.push(...json.query.embeddedin.map((m) => m.title));
      if (!json.continue) break;
      cont = json.continue;
    }
    return titles.sort();
  });
}

/** Wikitext of a page, from the cache when available. */
export function fetchPage(title: string, opts: ClientOptions): Promise<CachedPage> {
  return cached(`page_${title}`, opts, async () => {
    const json = (await apiGet({
      action: "parse",
      page: title,
      prop: "wikitext|revid",
      redirects: "1",
    })) as { parse: { title: string; revid: number; wikitext: string } };
    return {
      title: json.parse.title,
      revid: json.parse.revid,
      fetchedAt: new Date().toISOString(),
      wikitext: json.parse.wikitext,
    };
  });
}

/** Icons are shown at 36 px; this keeps them sharp on high-density screens at a fraction of the original size. */
const ICON_SIZE = 72;

/**
 * Downloads wiki icons into `dir` (public/icons). The Fandom CDN refuses other sites, so the
 * files come from the Overwatch wiki on weirdgloop.org, which allows it (same CC BY-SA content).
 * Files already on disk are kept; files the wiki does not have are listed in
 * data/raw/wiki/icons-missing.json so they are not asked again. Returns the files now on disk.
 */
export async function downloadIcons(files: string[], dir: string, opts: ClientOptions): Promise<Set<string>> {
  const missingFile = join(RAW_DIR, "icons-missing.json");
  let missing = new Set<string>();
  if (!opts.refresh) {
    try {
      missing = new Set(JSON.parse(await readFile(missingFile, "utf8")) as string[]);
    } catch {
      // nothing recorded yet
    }
  }
  await mkdir(dir, { recursive: true });
  const present = new Set<string>();
  let fetched = 0;
  for (const file of [...new Set(files)].sort()) {
    const path = join(dir, file);
    if (!opts.refresh && (await stat(path).then(() => true, () => false))) {
      present.add(file);
      continue;
    }
    if (missing.has(file)) continue;
    try {
      const res = await politeGet(`https://overwatch.weirdgloop.org/images/thumb/${encodeURIComponent(file)}/${ICON_SIZE}px-${encodeURIComponent(file)}`, 400);
      await writeFile(path, Buffer.from(await res.arrayBuffer()));
      present.add(file);
      if (++fetched % 50 === 0) console.log(`  icons: ${fetched} downloaded...`);
    } catch (e) {
      if (!String(e).includes("HTTP 404")) throw e;
      missing.add(file);
    }
  }
  await mkdir(RAW_DIR, { recursive: true });
  await writeFile(missingFile, JSON.stringify([...missing].sort(), null, 2) + "\n");
  return present;
}
