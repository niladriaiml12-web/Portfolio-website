"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { film } from "@/story/film";

/** Opens a case file over the wall. The wall stays where it was. */
export function FileDialog({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    d.focus();
    film.paused = true;
    document.documentElement.classList.add("locked");
    return () => {
      film.paused = false;
      document.documentElement.classList.remove("locked");
    };
  }, []);
  return (
    <dialog ref={box} className="file-dialog" tabIndex={-1} aria-label="Case file" onCancel={(e) => { e.preventDefault(); router.back(); }}>
      {children}
    </dialog>
  );
}
