import Link from "next/link";

export default function NotFound() {
  return (
    <main className="desk missing">
      <h1>This file is missing.</h1>
      <p>The page you asked for is not in the cabinet.</p>
      <Link className="btn" href="/">Back to the wall</Link>
    </main>
  );
}
