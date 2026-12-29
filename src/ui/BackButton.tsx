"use client";
import { useRouter } from "next/navigation";

export function BackButton() {
  const router = useRouter();
  return (
    <button type="button" className="btn" onClick={() => router.back()}>
      Back to the wall
    </button>
  );
}
