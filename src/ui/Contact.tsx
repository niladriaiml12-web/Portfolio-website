"use client";
import { type FormEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import { channels, mailLink, whatsappLink } from "@/lib/contact";
import { Icon } from "./Icon";

const topics = ["A job", "A project", "A question", "Just saying hi"];

export function Contact() {
  const desk = useRef<HTMLElement>(null), phone = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState(topics[1]);
  const [problem, setProblem] = useState("");

  // the things on the desk slide in when it comes into view
  useEffect(() => {
    const el = desk.current!;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && el.classList.add("in"), { threshold: 0.25 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const tilt = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !document.documentElement.classList.contains("film")) return;
    phone.current?.style.setProperty("--tx", String(e.clientX / innerWidth - 0.5));
    phone.current?.style.setProperty("--ty", String(e.clientY / innerHeight - 0.5));
  };

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const by = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value ?? "whatsapp";
    const f = new FormData(e.currentTarget), get = (k: string) => String(f.get(k) ?? "").trim();
    const text = `Hi ${profile.name.split(" ")[0]}, I'm ${get("name")}.\nIt's about: ${topic.toLowerCase()}.\n\n${get("message")}\n\nReach me at: ${get("reply")}`;
    const link = by === "email" ? mailLink(`${topic}, from ${get("name")}`, text) : whatsappLink(text);
    if (!link) return setProblem(`${by === "email" ? "Email" : "WhatsApp"} is not connected yet, so nothing was sent.`);
    setProblem("");
    if (by === "email") location.href = link;
    else window.open(link, "_blank", "noopener");
  };

  const chat = whatsappLink();
  const chatButton = <><Icon name="whatsapp" /> {chat ? "Message on WhatsApp" : "WhatsApp: coming soon"}</>;
  return (
    <section className="desk contact" id="contact" ref={desk} onPointerMove={tilt}>
      <div className="closing">
        <h2>Case closed. He’s free to work.</h2>
        <div className="evidence" aria-hidden="true">
          <div className="polaroid"><img src="/wall/front.jpg" alt="" loading="lazy" /><span className="stamp">Released</span></div>
          <p className="sticky">WhatsApp is the fastest</p>
          <svg className="string" viewBox="0 0 560 330" fill="none"><path d="M155 312C250 220 430 340 510 250S500 60 556 26" /></svg>
        </div>
      </div>

      <div className="phone" ref={phone}>
        <div className="screen">
          <img src="/wall/front.jpg" alt="" loading="lazy" />
          <p className="who">{profile.name}</p>
          <p className="what">{profile.role}</p>
          {chat ? <a className="btn wa" href={chat} target="_blank" rel="noopener noreferrer">{chatButton}</a> : <span className="btn wa soon">{chatButton}</span>}
          <ul>
            {channels.map((c) => {
              const inside = <><Icon name={c.id} /><span>{c.name}<small>{c.label || "Coming soon"}</small></span></>;
              return <li key={c.id}>{c.href ? <a href={c.href} target={c.id === "email" ? undefined : "_blank"} rel="noopener noreferrer">{inside}</a> : <span className="soon">{inside}</span>}</li>;
            })}
          </ul>
        </div>
      </div>

      <form className="sheet statement" onSubmit={send}>
        <h3>Leave a statement</h3>
        <fieldset>
          <legend>What is it about?</legend>
          {topics.map((t) => (
            <label key={t}><input type="radio" name="topic" value={t} checked={t === topic} onChange={() => setTopic(t)} /><span>{t}</span></label>
          ))}
        </fieldset>
        <label>Your name<input name="name" autoComplete="name" required /></label>
        <label>Your email or phone, so I can reply<input name="reply" autoComplete="email" required /></label>
        <label>Your message<textarea name="message" rows={5} required /></label>
        <div className="links">
          <button className="btn wa" value="whatsapp"><Icon name="whatsapp" /> Send on WhatsApp</button>
          <button className="btn line" value="email">Send by email</button>
        </div>
        <p className="problem" role="alert">{problem}</p>
      </form>
    </section>
  );
}
