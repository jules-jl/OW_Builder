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
