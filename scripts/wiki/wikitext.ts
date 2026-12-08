/** Minimal wikitext helpers: just enough to read the Stadium pages. */

export interface Template {
  /** Template name, trimmed (e.g. "Ability details"). */
  name: string;
  /** Unnamed parameters, in order. */
  positional: string[];
  /** Named parameters, values trimmed. */
  named: Record<string, string>;
  /** Headings above the template, outermost first (e.g. ["Hero Items", "Weapon"]). */
  sections: string[];
}

export function stripComments(text: string): string {
  return text.replace(/<!--[\s\S]*?(-->|$)/g, "");
}

/** Index just after the `}}` that closes the template opened at `start`. */
function templateEnd(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === "{" && text[i + 1] === "{") {
      depth++;
      i++;
    } else if (text[i] === "}" && text[i + 1] === "}") {
      depth--;
      i++;
      if (depth === 0) return i + 1;
    }
  }
  throw new Error(`Unclosed template at offset ${start}: ${text.slice(start, start + 80)}`);
}

/** Splits on `|` that are not nested inside `{{ }}` or `[[ ]]`. */
function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "{{" || two === "[[") {
      depth++;
      current += two;
      i++;
    } else if ((two === "}}" || two === "]]") && depth > 0) {
      depth--;
      current += two;
      i++;
    } else if (body[i] === "|" && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += body[i];
    }
  }
  parts.push(current);
  return parts;
}

function parseTemplate(source: string, sections: string[]): Template {
  const [rawName = "", ...params] = splitTopLevel(source.slice(2, -2));
  const positional: string[] = [];
  const named: Record<string, string> = {};
  for (const param of params) {
    const m = /^\s*([\w -]+?)\s*=([\s\S]*)$/.exec(param);
    if (m) named[m[1]!] = m[2]!.trim();
    else positional.push(param.trim());
  }
  return { name: rawName.trim(), positional, named, sections };
}

const HEADING = /^(={2,6})\s*(.*?)\s*\1\s*$/gm;

/**
 * Every top-level occurrence of the template `name` (case-sensitive, spaces and
 * underscores equivalent), with the headings it sits under.
 */
export function findTemplates(wikitext: string, name: string): Template[] {
  const text = stripComments(wikitext);
  const headings = [...text.matchAll(HEADING)].map((m) => ({
    index: m.index,
    level: m[1]!.length,
    title: m[2]!,
  }));

  const wanted = name.replace(/_/g, " ");
  const found: Template[] = [];
  let i = 0;
  while ((i = text.indexOf("{{", i)) !== -1) {
    const end = templateEnd(text, i);
    const source = text.slice(i, end);
    const tplName = /^\{\{\s*([^|}]*)/.exec(source)![1]!.trim().replace(/_/g, " ");
    if (tplName === wanted) {
      const stack: { level: number; title: string }[] = [];
      for (const h of headings) {
        if (h.index > i) break;
        while (stack.length && stack[stack.length - 1]!.level >= h.level) stack.pop();
        stack.push(h);
      }
      found.push(parseTemplate(source, stack.map((h) => h.title)));
    }
    i = end;
  }
  return found;
}

/** Turns wiki markup into plain text. Ability references in `[brackets]` are kept. */
export function cleanMarkup(text: string): string {
  let out = stripComments(text);
  // Innermost templates first, until none are left.
  for (let guard = 0; guard < 10 && /\{\{/.test(out); guard++) {
    out = out.replace(/\{\{([^{}]*)\}\}/g, (_, inner: string) => {
      const [, ...args] = inner.split("|").map((s) => s.trim());
      const named = (key: string) => args.find((a) => a.startsWith(`${key}=`))?.slice(key.length + 1).trim();
      const positional = args.filter((a) => a && !/^\w+=/.test(a));
      // {{sl|X|text=Y}} → Y; {{al|X}}, {{Ability Power|75}} → last argument;
      // {{sl|name=X}} → X; icon-only templates → ""
      return named("text") ?? positional.at(-1) ?? named("name") ?? "";
    });
  }
  out = out
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n");
  return out.trim();
}
