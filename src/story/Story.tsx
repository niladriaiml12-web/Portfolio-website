"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { awards, history } from "@/content/history";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skillGroups } from "@/content/skills";
import { leetcode } from "@/content/activity";
import type { Activity } from "@/three/board";
import type { Scene } from "@/three/scene";
import { Contact } from "@/ui/Contact";
import { Nav } from "@/ui/Nav";
import { Shot } from "@/ui/Shot";
import { createAir } from "./air";
import { film } from "./film";
import { bindReading } from "./reading";
import { playReel } from "./reel";
import { ANCHORS, ARRIVE, clamp, DESK, DIVE, ease, LEAVE, STORY_SCREENS } from "./timeline";

const NAV_OF_STOP = ["suspect", "projects", "projects", "projects", "skills", "history", "history", ""];
const isFilm = () => document.documentElement.classList.contains("film");

export function Story({ days }: { days: Activity }) {
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null), media = useRef<HTMLDivElement>(null), frames = useRef<HTMLCanvasElement>(null), poster = useRef<HTMLImageElement>(null), still = useRef<HTMLImageElement>(null), words = useRef<HTMLDivElement>(null), haze = useRef<HTMLCanvasElement>(null);
  const heroSeen = useRef(true);
  const [live, setLive] = useState(days);
  const [active, setActive] = useState("");
  const [ready, setReady] = useState(false);
  const [take, setTake] = useState(0); // goes up when the wall has to be built again
  const [close, setClose] = useState(false); // somebody reads a paper up close
  const wall = useRef<Scene | null>(null);
  const router = useRouter();

  const goTo = useCallback((id: string, smooth = true) => {
    if (!isFilm()) return document.getElementById(id)?.scrollIntoView();
    const at = ANCHORS[id];
    if (at !== undefined) window.scrollTo({ top: at * stage.current!.offsetHeight, behavior: smooth ? "smooth" : "instant" });
  }, []);
  const follow = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!isFilm()) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, "", `#${id}`);
    goTo(id);
  };

  // the opening video plays for everyone, also where the 3D wall is off
  useEffect(() => playReel(frames.current!, () => (isFilm() ? heroSeen.current && !film.paused : scrollY < innerHeight)), []);

  useEffect(() => {
    if (!isFilm()) return;
    let dead = false, scene: Scene | null = null, raf = 0, last = 0, s = -1, H = stage.current!.offsetHeight, heroOn = true, on = -2, nav = "", near = false, from = 0;
    const pointer = { x: 0, y: 0 };
    const air = createAir(haze.current!);
    const stops = [...stage.current!.querySelectorAll<HTMLElement>(".stop")];

    // today's GitHub activity; if it takes too long, the wall uses what came with the page
    const fresh: Promise<Activity> = fetch("/api/activity", { signal: AbortSignal.timeout(2500) })
      .then((r) => r.json())
      .then((now: Activity | null) => now ?? days)
      .catch(() => days);

    fresh.then((now) => dead || setLive(now));
    import("@/three/scene")
      .then((m) => (dead ? null : m.createScene(canvas.current!, fresh, () => dead)))
      .then((made) => {
        if (dead) return made?.dispose();
        wall.current = scene = made;
        setReady(true);
        const img = new Image();
        img.src = "/video/placard.jpg";
        img.decode().then(() => still.current && (still.current.src = img.src)).catch(() => {});
      })
      .catch((e) => {
        console.error("The 3D wall could not start, showing the plain page instead.", e);
        plain();
      });
    const plain = () => {
      document.documentElement.classList.remove("film");
      cancelAnimationFrame(raf);
      dead = true;
    };

    // phones sometimes take the graphics memory back, mostly while another app is open. The wall would stay frozen, so build it again
    const rebuild = () => {
      if (document.hidden) return document.addEventListener("visibilitychange", rebuild, { once: true });
      if (dead) return;
      if (take > 2) return plain();
      setReady(false);
      setTake(take + 1);
    };

    if (location.hash) goTo(location.hash.slice(1), false);
    s = scrollY / H;

    const draw = (dt: number) => {
      // opening video: the words leave first, then the camera dives into the photo
      const h = ease((s - DIVE[0]) / (DIVE[1] - DIVE[0])), show = h < 1;
      if (show || heroOn) {
        hero.current!.style.visibility = show ? "" : "hidden";
        hero.current!.style.opacity = String(0.999 - 0.999 * ease((h - 0.5) / 0.5));
        media.current!.style.transform = `scale(${1 + h * 1.5})`;
        words.current!.style.opacity = String(1 - clamp((s - 0.12) / 0.3));
        words.current!.style.transform = `translateY(${-clamp(s / 0.5) * 60}px)`;
        words.current!.style.pointerEvents = s > 0.3 ? "none" : "";
        const sharp = clamp((h - 0.02) * 6), covered = sharp === 1 && !!still.current!.src;
        still.current!.style.opacity = String(0.01 + sharp * 0.99); // never fully off, so it is ready when the zoom starts
        // small graphics chips stutter when they paint pictures that lie behind another one, so leave those out
        frames.current!.style.visibility = covered ? "hidden" : "";
        poster.current!.style.visibility = covered || frames.current!.style.opacity === "1" ? "hidden" : "";
        heroSeen.current = show && (h < 0.2 || !still.current!.src); // from there on the sharp still covers it
        if (show) air?.frame(dt, h, pointer);
        heroOn = show;
      }
      // the words of each stop
      let now = -1;
      for (let i = 0; i < ARRIVE.length; i++) if (s > ARRIVE[i] - 0.25 && s < LEAVE[i] + 0.2) now = i;
      if (now !== on) stops.forEach((el, i) => el.classList.toggle("on", i === (on = now)));
      const place = s > DESK - 0.5 ? "contact" : now >= 0 ? NAV_OF_STOP[now] : s < 0.8 ? "" : nav;
      if (place !== nav) setActive((nav = place));
      if (scene && h > 0.42 && s < DESK) scene.frame(s, dt, pointer); // before that, the photo still covers the wall
    };

    let rest = 0, skip = false;
    const loop = (t: number) => {
      if (!hero.current) return; // the visitor has just left this page
      raf = requestAnimationFrame(loop);
      const goal = scrollY / H;
      // nobody is scrolling: draw every second picture only, so phones stay cool and keep their speed
      rest = goal === s ? rest + 1 : 0;
      if (rest > 60 && (skip = !skip)) return;
      const dt = Math.min(100, t - (last || t));
      last = t;
      if (film.paused) return;
      // scrolling on ends the reading
      const reads = !!scene?.reading();
      if (reads !== near) setClose((near = reads));
      if (!reads) from = goal;
      else if (Math.abs(goal - from) > 0.04) scene!.release();
      s += (goal - s) * (1 - Math.exp(-dt / 120));
      if (Math.abs(goal - s) < 0.0004) s = goal;
      draw(dt);
    };
    raf = requestAnimationFrame(loop);

    const onResize = () => {
      const at = scrollY / H, was = H;
      H = stage.current!.offsetHeight;
      scene?.resize();
      air?.resize();
      if (H !== was) window.scrollTo({ top: at * H, behavior: "instant" });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      rest = 0;
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
      if (!canvas.current || e.buttons) return;
      const hit = e.target === canvas.current ? scene?.pick(e.clientX, e.clientY) : undefined;
      canvas.current.style.cursor = hit?.slug ? "pointer" : hit?.close ? "zoom-out" : hit ? "zoom-in" : scene?.reading() ? "grab" : "";
    };
    const onHash = () => goTo(location.hash.slice(1));
    // keyboard: when a button of a stop gets focus, take the camera there
    const onFocus = (e: FocusEvent) => {
      const i = stops.findIndex((el) => el.contains(e.target as Node));
      if (i >= 0 && i !== on) window.scrollTo({ top: (ARRIVE[i] + 0.35) * H, behavior: "instant" });
      if (hero.current!.contains(e.target as Node) && s > 0.3) window.scrollTo({ top: 0, behavior: "instant" });
    };
    const area = stage.current!, pic = canvas.current!;
    const unbind = bindReading(pic, () => scene, (slug) => router.push(`/projects/${slug}`, { scroll: false }), () => void (rest = 0));
    addEventListener("resize", onResize);
    addEventListener("pointermove", onMove);
    addEventListener("hashchange", onHash);
    area.addEventListener("focusin", onFocus);
    pic.addEventListener("webglcontextlost", rebuild);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      removeEventListener("hashchange", onHash);
      area.removeEventListener("focusin", onFocus);
      unbind();
      wall.current = null;
      setClose(false);
      pic.removeEventListener("webglcontextlost", rebuild);
      document.removeEventListener("visibilitychange", rebuild);
      scene?.dispose();
      air?.dispose();
    };
  }, [days, goTo, router, take]);

  return (
    <>
      <Nav active={active} follow={follow} />
      <main>
        <div className="reel" ref={root} style={{ "--screens": STORY_SCREENS } as React.CSSProperties}>
          <div className={close ? "stage reading" : "stage"} ref={stage}>
            <canvas className="wall" key={`wall${take}`} ref={canvas} aria-hidden="true" />
            <div className="grade" aria-hidden="true" />
            {!ready && <p className="loading" role="status">Opening the case</p>}

            <section className="hero" ref={hero}>
              <div className="media" ref={media}>
                <img ref={poster} src="/video/poster.jpg" alt={`${profile.name} holding a name board in a police line-up`} />
                <canvas className="frames" ref={frames} aria-hidden="true" />
                {/* a sharper still for the zoom. It loads after everything else */}
                <img className="still" ref={still} alt="" />
              </div>
              <canvas className="air" key={`air${take}`} ref={haze} aria-hidden="true" />
              <div className="hero-grade" aria-hidden="true" />
              <div className="hero-words" ref={words}>
                <h1>{profile.headline}</h1>
                <p>{profile.intro}</p>
                <div className="links">
                  <a className="btn play" href="#suspect" onClick={(e) => follow(e, "suspect")}>Open the case</a>
                  <Link className="btn ghost" href="/resume">Quick version</Link>
                </div>
              </div>
            </section>

            <div className="stops">
              <section className="stop" id="suspect">
                <div className="words">
                  <h2>The suspect</h2>
                  {profile.statement.map((t) => <p key={t}>{t}</p>)}
                </div>
                <p className="hint" aria-hidden="true">Tap any paper to read it up close.</p>
              </section>
              {projects.slice(0, 3).map((p, i) => (
                <section className="stop" id={i ? `project-${i + 1}` : "projects"} key={p.slug}>
                  <div className="plain-only"><Shot project={p} index={0} /></div>
                  <div className="words">
                    <h2>{p.title}</h2>
                    <p>{p.summary}</p>
                    <ul className="chips">{p.stack.slice(0, 4).map((t) => <li key={t.name}>{t.name}</li>)}</ul>
                  </div>
                  <Link className="btn" href={`/projects/${p.slug}`} scroll={false}>Open the file<span className="sr"> of {p.title}</span></Link>
                </section>
              ))}
              <section className="stop" id="skills">
                <div className="words">
                  <h2>What he works with</h2>
                  <dl>{skillGroups.map((g) => <div key={g.name}><dt>{g.name}</dt><dd>{g.items.join(", ")}</dd></div>)}</dl>
                </div>
              </section>
              <section className="stop" id="history">
                <div className="words">
                  <h2>Where he’s been</h2>
                  <dl>
                    {history.map((h) => <div key={h.title}><dt>{h.title}</dt><dd>{h.lines.join(". ")}</dd></div>)}
                    <div><dt>Awards</dt><dd>{awards.join(". ")}</dd></div>
                  </dl>
                </div>
              </section>
              <section className="stop" id="record">
                <div className="words">
                  <h2>Caught on record</h2>
                  <p>{live.sample ? "A sample of my GitHub activity." : `${live.total.toLocaleString("en")} GitHub contributions in the last nine months.${live.push ? ` Last push: ${live.push.repo}, ${live.push.day}.` : ""}`}{leetcode.sample ? "" : " Problems solved on LeetCode are next to it."}</p>
                  {profile.github && <p><a href={`https://github.com/${profile.github}`}>{profile.github} on GitHub</a></p>}
                </div>
              </section>
              <section className="stop finale" id="overview">
                <div>
                  <h2>Every thread leads back to him.</h2>
                  <p className="hint" aria-hidden="true">Tap any paper to read it up close.</p>
                </div>
                <a className="btn" href="#contact" onClick={(e) => follow(e, "contact")}>Close the case</a>
              </section>
            </div>
            {close && <button className="btn leave" type="button" onClick={() => wall.current?.release()}>Back to the wall</button>}
          </div>
        </div>
        <Contact />
      </main>
    </>
  );
}
