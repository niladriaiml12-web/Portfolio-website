import { getActivity } from "@/lib/github";

export const dynamic = "force-dynamic";

/** Read by the wall each time the site is opened. */
export async function GET() {
  const live = await getActivity();
  return Response.json(live, { headers: { "Cache-Control": live ? "public, max-age=0, s-maxage=300" : "no-store" } });
}
