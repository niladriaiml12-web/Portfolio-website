import { profile } from "@/content/profile";

/** levels: 0 to 4 per day for the last 38 weeks, oldest first, starting on a Sunday. */
export type Live = { levels: number[]; total: number; push: { repo: string; day: string } | null };

const WEEKS = 38;
const KEEP = 5 * 60_000;
let saved: { at: number; data: Live } | null = null;

/**
 * The public activity chart from your GitHub profile. No token needed: it is the same chart every visitor of the profile sees.
 * Kept for five minutes. If GitHub can't be reached, the last good answer is used, or null when there is none.
 * live: false is for the copy built into the page, which Next.js refreshes by itself.
 */
export async function getActivity(live = true): Promise<Live | null> {
  if (!profile.github) return null;
  if (saved && Date.now() - saved.at < KEEP) return saved.data;
  try {
    const [chart, push] = await Promise.all([readChart(profile.github, live), readLastPush(profile.github, live).catch(() => null)]);
    saved = { at: Date.now(), data: { ...chart, push: push ?? saved?.data.push ?? null } };
  } catch (e) {
    console.warn("GitHub activity could not be read:", e);
  }
  return saved?.data ?? null;
}

async function get(url: string, live: boolean) {
  const res = await fetch(url, { ...(live ? { cache: "no-store" } : { next: { revalidate: 3600 } }), signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

async function readChart(user: string, live: boolean) {
  const html = await (await get(`https://github.com/users/${user}/contributions`, live)).text();
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
  const counts = new Map([...html.matchAll(/<tool-tip\b([^>]*)>\s*([\d,]+) contribution/g)].map((m) => [attr(m[1], "for"), Number(m[2].replace(/,/g, ""))]));
  const days = [...html.matchAll(/<td\b[^>]*\bdata-date=[^>]*>/g)]
    .map(([tag]) => ({ date: attr(tag, "data-date"), level: Math.min(4, Number(attr(tag, "data-level")) || 0), count: counts.get(attr(tag, "id")) ?? 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300) throw new Error("GitHub changed how its activity chart is written");
  const shown = days.slice(Math.max(0, Math.ceil(days.length / 7) - WEEKS) * 7);
  return { levels: shown.map((d) => d.level), total: shown.reduce((sum, d) => sum + d.count, 0) };
}

async function readLastPush(user: string, live: boolean) {
  const [repo] = (await (await get(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=1`, live)).json()) as { name: string; pushed_at: string }[];
  return repo ? { repo: repo.name, day: new Date(repo.pushed_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }) } : null;
}
