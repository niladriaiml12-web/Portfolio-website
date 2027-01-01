import type { Metadata } from "next";
import Link from "next/link";
import { awards, history } from "@/content/history";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { skillGroups } from "@/content/skills";
import { channels, whatsappLink } from "@/lib/contact";

export const metadata: Metadata = { title: "Résumé" };

export default function Resume() {
  const links = [...channels.map((c) => ({ name: c.name, href: c.href })), { name: "WhatsApp", href: whatsappLink() }].filter((l) => l.href);
  return (
    <main className="desk resume">
      <nav className="bar" aria-label="Résumé">
        <Link href="/" className="brand">{profile.name}</Link>
        <div className="menu">
          {profile.resumePdf && <a href={`/${profile.resumePdf}`} download>Download PDF</a>}
          <Link className="btn" href="/">Open the case</Link>
        </div>
      </nav>
      <article className="sheet">
        <h1>{profile.name}</h1>
        <p className="lead">{profile.role}</p>
        <p className="contacts">{links.map((l) => <a key={l.name} href={l.href}>{l.name}</a>)}</p>
        <p>{profile.statement.slice(0, 2).join(" ")}</p>
        <h2>Projects</h2>
        <ul className="rows">
          {projects.map((p) => (
            <li key={p.slug}>
              <h3><Link href={`/projects/${p.slug}`}>{p.title}</Link></h3>
              <p>{p.type}. {p.summary}</p>
              {p.stack.length > 0 && <p className="small">{p.stack.map((s) => s.name).join(", ")}</p>}
            </li>
          ))}
        </ul>
        <h2>Skills</h2>
        <dl>{skillGroups.map((g) => <div key={g.name}><dt>{g.name}</dt><dd>{g.items.join(", ")}</dd></div>)}</dl>
        <h2>History</h2>
        <ul className="rows">
          {[...history].reverse().map((h) => <li key={h.title}><h3>{h.title}</h3><p>{h.lines.join(". ")}</p></li>)}
          <li><h3>Awards</h3><p>{awards.join(". ")}</p></li>
        </ul>
      </article>
    </main>
  );
}
