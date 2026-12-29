"use client";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/content/projects";
import { drawArt } from "@/lib/art";

/** A project photo. Until there is one, or if the file is missing, it draws a sample picture. */
export function Shot({ project, index, wide = true }: { project: Project; index: number; wide?: boolean }) {
  const photo = project.photos[index];
  const [broken, setBroken] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const showArt = !photo || broken;
  const phones = project.kind === "app" && wide;
  useEffect(() => {
    const c = canvas.current;
    if (!showArt || !c) return;
    let dead = false;
    Promise.all(["500", "600", "700"].map((w) => document.fonts.load(`${w} 20px "Barlow Semi Condensed"`))).then(() => {
      if (dead) return;
      const ctx = c.getContext("2d")!;
      if (!phones) return drawArt(ctx, project.kind, c.width, c.height, index);
      ctx.fillStyle = "#17323a";
      ctx.fillRect(0, 0, c.width, c.height);
      const h = c.height * 0.86, w = h / 2.03, gap = (c.width - w * 3) / 4;
      for (const n of [0, 1, 2]) { ctx.save(); ctx.translate(gap + n * (w + gap), c.height * 0.07); drawArt(ctx, "app", w, h, n); ctx.restore(); }
    });
    return () => void (dead = true);
  }, [showArt, project, index, phones]);
  if (showArt) return <canvas ref={canvas} className="shot" width={1140} height={720} role="img" aria-label="Sample picture" />;
  return <img className="shot" src={`/projects/${project.slug}/${photo.file}`} alt={photo.caption} loading="lazy" onError={() => setBroken(true)} />;
}
