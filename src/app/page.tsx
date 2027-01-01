import { getActivity } from "@/lib/github";
import { seeded } from "@/lib/art";
import { Story } from "@/story/Story";

export const revalidate = 3600;

/** A made-up pattern for the wall, used only when GitHub can't be read. The wall says it is a sample. */
function sample() {
  const rnd = seeded(5);
  return Array.from({ length: 7 * 38 }, (_, i) => (rnd() < 0.24 ? 0 : Math.min(4, Math.max(1, Math.round(2 + 1.6 * Math.sin(Math.floor(i / 7) / 5) + rnd() * 1.6 - 0.8)))));
}

export default async function Home() {
  const real = await getActivity(false);
  return <Story days={real ?? { levels: sample(), sample: true }} />;
}
