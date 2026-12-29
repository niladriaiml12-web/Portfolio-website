import { profile } from "@/content/profile";

const digits = profile.whatsapp.replace(/\D/g, "");

export const whatsappLink = (text = `Hi ${profile.name.split(" ")[0]}, I saw your portfolio.`) =>
  digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "";

export const mailLink = (subject = "", body = "") =>
  profile.email ? `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : "";

export const channels = [
  { id: "instagram", name: "Instagram", label: profile.instagram && `@${profile.instagram}`, href: profile.instagram && `https://instagram.com/${profile.instagram}` },
  { id: "linkedin", name: "LinkedIn", label: profile.linkedin && "My profile", href: profile.linkedin },
  { id: "github", name: "GitHub", label: profile.github, href: profile.github && `https://github.com/${profile.github}` },
  { id: "email", name: "Email", label: profile.email, href: mailLink("Hello from your portfolio") },
] as const;
