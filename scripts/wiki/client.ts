import { mkdir, readFile, writeFile } from "node:fs/promises";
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

/**
 * Direct (CDN) URLs of wiki files. Special:FilePath redirects are refused to
 * browsers on other sites, the CDN URLs are not. Cached in data/raw/wiki/images.json;
 * only files missing from the cache are asked, 50 per request.
 */
export async function fetchImageUrls(files: string[], opts: ClientOptions): Promise<Map<string, string>> {
  const cacheFile = join(RAW_DIR, "images.json");
  let cache: Record<string, string | null> = {};
  if (!opts.refresh) {
    try {
      cache = JSON.parse(await readFile(cacheFile, "utf8")) as Record<string, string | null>;
    } catch {
      // no cache yet
    }
  }
  const missing = [...new Set(files)].filter((f) => !(f in cache)).sort();
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    const json = (await apiGet({
      action: "query",
      titles: batch.map((f) => `File:${f}`).join("|"),
      prop: "imageinfo",
      iiprop: "url",
    })) as {
      query: {
        pages: { title: string; imageinfo?: { url: string }[] }[];
        normalized?: { from: string; to: string }[];
      };
    };
    const byTitle = new Map(json.query.pages.map((p) => [p.title, p.imageinfo?.[0]?.url ?? null]));
    const normalized = new Map((json.query.normalized ?? []).map((n) => [n.from, n.to]));
    for (const file of batch) {
      const title = normalized.get(`File:${file}`) ?? `File:${file}`;
      cache[file] = byTitle.get(title) ?? null;
    }
  }
  if (missing.length) {
    await mkdir(RAW_DIR, { recursive: true });
    await writeFile(cacheFile, JSON.stringify(cache, null, 2) + "\n");
  }
  return new Map(Object.entries(cache).filter((e): e is [string, string] => e[1] !== null));
}
