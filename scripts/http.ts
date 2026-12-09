/** HTTP GET shared by the data scripts: one identifiable user agent, and a pause between requests to the same host. */

const USER_AGENT = "ow-stadium-builder/0.1 (personal non-commercial project)";
const DELAY_MS = 1500;

const lastRequest = new Map<string, number>();

export async function politeGet(url: string, delayMs = DELAY_MS): Promise<Response> {
  const host = new URL(url).host;
  const wait = (lastRequest.get(host) ?? 0) + delayMs - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest.set(host, Date.now());

  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}
