import { type MatchRecord, readRecords } from "../history/records";

const KEY = "ow-stadium-builder.matches";

/** Matches saved in this browser. A missing or broken entry gives an empty list. */
export function loadRecords(): MatchRecord[] {
  try {
    return readRecords(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
}

/** False when the browser refused to store (private mode, full quota). */
export function saveRecords(records: MatchRecord[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}
