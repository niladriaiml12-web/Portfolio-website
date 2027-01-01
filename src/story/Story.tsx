"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { certificates, history } from "@/content/history";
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
import { ANCHORS, ARRIVE, clamp, DESK, DIVE, ease, LEAVE, STORY_SCREENS } from "./timeline";

const NAV_OF_STOP = ["suspect", "projects", "projects", "projects", "skills", "history", "history", ""];
const isFilm = () => document.documentElement.classList.contains("film");

export function Story({ days }: { days: Activity }) {
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null), media = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), still = useRef<HTMLImageElement>(null), words = useRef<HTMLDivElement>(null), haze = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(days);
  const [active, setActive] = useState("");
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const wantPlay = useRef(true);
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

  // pick a video that fits this screen
  useEffect(() => {
    const v = video.current!;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || !isFilm()) return; // the still picture stays
    v.src = innerWidth * Math.min(devicePixelRatio, 2) >= 1600 ? "/video/intro-1440.mp4" : "/video/intro-1080.mp4";
    v.play().catch((e: Error) => {
      if (e.name !== "NotAllowedError") return;
      wantPlay.current = false; // this browser only plays after a click on the play button
      setPlaying(false);
    });
  }, []);

  useEffect(() => {
    if (!isFilm()) return;
    let dead = false, scene: Scene | null = null, raf = 0, last = 0, s = -1, H = stage.current!.offsetHeight, heroOn = true, on = -2, nav = "";
    const pointer = { x: 0, y: 0 };
    const air = createAir(haze.current!);
    const stops = [...stage.current!.querySelectorAll<HTMLElement>(".stop")];

    // today's GitHub activity; if it takes too long, the wall uses what came with the page
    const fresh: Promise<Activity> = fetch("/api/activity", { signal: AbortSignal.timeout(2500) })
      .then((r) => r.json())
      .then((now: Activity | null) => now ?? days)
      .catch(() => days);

    Promise.all([import("@/three/scene"), fresh])
      .then(([m, now]) => {
        if (dead) return null;
        setLive(now);
        return m.createScene(canvas.current!, now, () => dead);
      })
      .then((made) => {
        if (dead) return made?.dispose();
        scene = made;
        setReady(true);
        const img = new Image();
        img.src = "/video/placard.jpg";
        img.decode().then(() => still.current && (still.current.src = img.src)).catch(() => {});
      })
      .catch((e) => {
        console.error("The 3D wall could not start, showing the plain page instead.", e);
        document.documentElement.classList.remove("film");
        cancelAnimationFrame(raf);
        dead = true;
      });

    if (location.hash) goTo(location.hash.slice(1), false);
    s = scrollY / H;

    const draw = (dt: number) => {
      // opening video: the words leave first, then the camera dives into the photo
      const h = ease((s - DIVE[0]) / (DIVE[1] - DIVE[0])), show = h < 1;
      if (show || heroOn) {
        const v = video.current!;
        hero.current!.style.visibility = show ? "" : "hidden";
        hero.current!.style.opacity = String(0.999 - 0.999 * ease((h - 0.5) / 0.5));
        media.current!.style.transform = `scale(${1 + h * 1.5})`;
        words.current!.style.opacity = String(1 - clamp((s - 0.12) / 0.3));
        words.current!.style.transform = `translateY(${-clamp(s / 0.5) * 60}px)`;
        words.current!.style.pointerEvents = s > 0.3 ? "none" : "";
        still.current!.style.opacity = String(0.01 + clamp((h - 0.02) * 6) * 0.99); // never fully off, so it is ready when the zoom starts
        const run = show && wantPlay.current && !film.paused;
        if (v.src && run === v.paused) run ? v.play().catch(() => {}) : v.pause();
        if (show) air?.frame(dt, h, pointer, wantPlay.current);
        heroOn = show;
      }
      // the words of each stop
      let now = -1;
      for (let i = 0; i < ARRIVE.length; i++) if (s > ARRIVE[i] - 0.25 && s < LEAVE[i] + 0.2) now = i;
      if (now !== on) stops.forEach((el, i) => el.classList.toggle("on", i === (on = now)));
      const place = s > DESK - 0.5 ? "contact" : now >= 0 ? NAV_OF_STOP[now] : s < 0.8 ? "" : nav;
      if (place !== nav) setActive((nav = place));
      if (scene && s > 0.2 && s < DESK) scene.frame(s, dt, pointer);
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(100, t - (last || t));
      last = t;
      if (film.paused) return;
      const goal = scrollY / H;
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
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
      if (canvas.current) canvas.current.style.cursor = e.target === canvas.current && scene?.pick(e.clientX, e.clientY) ? "pointer" : "";
    };
    const onHash = () => goTo(location.hash.slice(1));
    // keyboard: when a button of a stop gets focus, take the camera there
    const onFocus = (e: FocusEvent) => {
      const i = stops.findIndex((el) => el.contains(e.target as Node));
      if (i >= 0 && i !== on) window.scrollTo({ top: (ARRIVE[i] + 0.35) * H, behavior: "instant" });
      if (hero.current!.contains(e.target as Node) && s > 0.3) window.scrollTo({ top: 0, behavior: "instant" });
    };
    const onClick = (e: globalThis.MouseEvent) => {
      const slug = scene?.pick(e.clientX, e.clientY);
      if (slug) router.push(`/projects/${slug}`, { scroll: false });
    };
    const area = stage.current!, pic = canvas.current!;
    addEventListener("resize", onResize);
    addEventListener("pointermove", onMove);
    addEventListener("hashchange", onHash);
    area.addEventListener("focusin", onFocus);
    pic.addEventListener("click", onClick);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      removeEventListener("hashchange", onHash);
      area.removeEventListener("focusin", onFocus);
      pic.removeEventListener("click", onClick);
      scene?.dispose();
      air?.dispose();
    };
  }, [days, goTo, router]);

  const toggle = () => {
    const v = video.current!;
    const on = (wantPlay.current = !wantPlay.current);
    setPlaying(on);
    if (v.src) on ? v.play().catch(() => {}) : v.pause();
  };

  return (
    <>
      <Nav active={active} follow={follow} />
      <main>
        <div className="reel" ref={root} style={{ "--screens": STORY_SCREENS } as React.CSSProperties}>
          <div className="stage" ref={stage}>
            <canvas className="wall" ref={canvas} aria-hidden="true" />
            <div className="grade" aria-hidden="true" />
            {!ready && <p className="loading" role="status">Opening the case</p>}

            <section className="hero" ref={hero}>
              <div className="media" ref={media}>
                <video ref={video} poster="/video/poster.jpg" muted loop playsInline preload="auto" aria-label={`${profile.name} holding a name board in a police line-up`} />
                {/* a sharper still for the zoom. It loads after everything else */}
                <img ref={still} alt="" />
              </div>
              <canvas className="air" ref={haze} aria-hidden="true" />
              <div className="hero-grade" aria-hidden="true" />
              <div className="hero-words" ref={words}>
                <h1>{profile.headline}</h1>
                <p>{profile.intro}</p>
                <div className="links">
                  <a className="btn play" href="#suspect" onClick={(e) => follow(e, "suspect")}>Open the case</a>
                  <Link className="btn ghost" href="/resume">Quick version</Link>
                </div>
              </div>
              <button type="button" className="pause" onClick={toggle} aria-label={playing ? "Pause the video" : "Play the video"}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M4 2l10 6-10 6z"} /></svg>
              </button>
            </section>

            <div className="stops">
              <section className="stop" id="suspect">
                <div className="words">
                  <h2>The suspect</h2>
                  {profile.statement.map((t) => <p key={t}>{t}</p>)}
                </div>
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
                    <div><dt>Certificates</dt><dd>{certificates.join(", ")}</dd></div>
                  </dl>
                </div>
              </section>
              <section className="stop" id="record">
                <div className="words">
                  <h2>Caught on record</h2>
                  <p>{live.sample ? "A sample of my GitHub activity." : `${live.total.toLocaleString("en")} GitHub contributions in the last nine months.${live.push ? ` Last push: ${live.push.repo}, ${live.push.day}.` : ""}`}{leetcode.sample ? " The LeetCode log is a sample for now." : " Problems solved on LeetCode are next to it."}</p>
                  {profile.github && <p><a href={`https://github.com/${profile.github}`}>{profile.github} on GitHub</a></p>}
                </div>
              </section>
              <section className="stop finale" id="overview">
                <h2>Every thread leads back to him.</h2>
                <a className="btn" href="#contact" onClick={(e) => follow(e, "contact")}>Close the case</a>
              </section>
            </div>
          </div>
        </div>
        <Contact />
      </main>
    </>
  );
}
