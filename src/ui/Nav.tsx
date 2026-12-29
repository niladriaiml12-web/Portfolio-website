"use client";
import Link from "next/link";
import { type MouseEvent, useRef } from "react";
import { profile } from "@/content/profile";

const items = [["suspect", "Suspect"], ["projects", "Projects"], ["skills", "Skills"], ["history", "History"], ["contact", "Contact"]] as const;

export function Nav({ active, follow }: { active: string; follow: (e: MouseEvent<HTMLAnchorElement>, id: string) => void }) {
  const menu = useRef<HTMLDialogElement>(null);
  const links = items.map(([id, name]) => (
    <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined} onClick={(e) => { menu.current?.close(); follow(e, id); }}>{name}</a>
  ));
  return (
    <header className="bar top">
      <a className="brand" href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{profile.name}</a>
      <nav className="menu wide-only" aria-label="Main">
        {links}
        <Link className="btn" href="/resume">Résumé</Link>
      </nav>
      <button type="button" className="menu-button" onClick={() => menu.current?.showModal()}>Menu</button>
      <dialog ref={menu} className="menu-dialog" aria-label="Menu">
        <button type="button" className="menu-button" onClick={() => menu.current?.close()}>Close</button>
        <nav aria-label="Main">
          {links}
          <Link href="/resume">Résumé</Link>
        </nav>
      </dialog>
    </header>
  );
}
