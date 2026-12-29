import { profile } from "@/content/profile";

/** Contribution levels for the last 38 weeks, 0 to 4, oldest day first. Null when no token is set or GitHub can't be reached. */
export async function getActivity(): Promise<number[] | null> {
  const token = process.env.GITHUB_TOKEN;
  if (!token || !profile.github) return null;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{contributionLevel}}}}}}`,
        variables: { login: profile.github },
      }),
      next: { revalidate: 86400 },
    });
    const weeks = (await res.json()).data.user.contributionsCollection.contributionCalendar.weeks as { contributionDays: { contributionLevel: string }[] }[];
    const level: Record<string, number> = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
    return weeks.slice(-38).flatMap((w) => w.contributionDays.map((d) => level[d.contributionLevel] ?? 0));
  } catch {
    return null;
  }
}
