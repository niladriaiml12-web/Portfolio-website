import Link from "next/link";
import { Fragment } from "react";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { BackButton } from "./BackButton";
import { Shot } from "./Shot";

const Out = ({ href, label, kind }: { href: string; label: string; kind: string }) =>
  href ? (
    <a className={`btn ${kind}`} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
  ) : (
    <span className={`btn ${kind} soon`}>{label}: coming soon</span>
  );

export function CaseFile({ slug, overWall = false }: { slug: string; overWall?: boolean }) {
  const i = projects.findIndex((p) => p.slug === slug), p = projects[i];
  if (!p) return null;
  const prev = projects[(i + projects.length - 1) % projects.length], next = projects[(i + 1) % projects.length];
  const extra = p.photos.length ? p.photos.slice(1).map((_, n) => n + 1) : [1, 2];
  return (
    <main className="desk file">
      <nav className="bar" aria-label="Case files">
        <Link href="/" className="brand">{profile.name}</Link>
        <div className="menu">
          <Link href={`/projects/${prev.slug}`} replace={overWall} scroll={!overWall}>Previous<span className="wide-only"> file</span></Link>
          <Link href={`/projects/${next.slug}`} replace={overWall} scroll={!overWall}>Next<span className="wide-only"> file</span></Link>
          {overWall ? <BackButton /> : <Link className="btn" href={i < 3 ? `/#${i ? `project-${i + 1}` : "projects"}` : "/"}>Back to the wall</Link>}
        </div>
      </nav>
      <article className="folder">
        <div className="sheet left">
          <h1>{p.title}</h1>
          <p className="lead">{p.summary}</p>
          <Shot project={p} index={0} />
          <p className="pen">{p.photos[0]?.caption ?? "Sample picture. Add yours here."}</p>
          <div className="links">
            <Out href={p.links.live} label="Open the live site" kind="dark" />
            <Out href={p.links.code} label="See the code" kind="line" />
          </div>
          {extra.length > 0 && (
            <ul className="gallery">
              {extra.map((n) => (
                <li key={n}>
                  <Shot project={p} index={n} />
                  <p className="pen">{p.photos[n]?.caption ?? `Photo ${n + 1} goes here`}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sheet right">
          <p className="kind">{p.type}</p>
          <h2>The problem</h2>
          <p>{p.problem}</p>
          <h2>What I did</h2>
          <p>{p.work}</p>
          <h2>How it fits together</h2>
          <div className="stack">
            {p.stack.map((s, n) => (
              <Fragment key={s.name}>
                {n > 0 && <svg viewBox="0 0 40 30" aria-hidden="true"><path d="M4 10Q20 28 36 10" /><circle cx="4" cy="10" r="4" /><circle cx="36" cy="10" r="4" /></svg>}
                <div><b>{s.name}</b>{s.use}</div>
              </Fragment>
            ))}
          </div>
          <h2>The result</h2>
          <p>{p.result}</p>
          <span className="stamp">{p.links.live ? "Shipped" : "Case open"}</span>
        </div>
      </article>
    </main>
  );
}
