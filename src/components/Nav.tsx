import { Link } from "@tanstack/react-router";

const items = [
  { to: "/", label: "Camera" },
  { to: "/guidance", label: "Guidance" },
  { to: "/assistant", label: "Assistant" },
] as const;

export function Nav() {
  return (
    <nav aria-label="Main" className="sticky bottom-0 grid grid-cols-3 gap-2 border-t-2 bg-background p-2">
      {items.map((i) => (
        <Link key={i.to} to={i.to} className="rounded-xl py-4 text-center text-lg font-bold text-foreground"
          activeProps={{ className: "bg-primary text-primary-foreground", "aria-current": "page" }}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-4 pt-5 pb-2"><h1 className="text-3xl font-bold"><span className="text-primary">VisionAid</span> · {title}</h1></header>
      <main className="flex flex-1 flex-col gap-4 px-4 pb-4">{children}</main>
      <Nav />
    </div>
  );
}

export function Status({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "ok" | "error" }) {
  const cls = tone === "error" ? "border-destructive text-destructive" : tone === "ok" ? "border-success text-success" : "border-accent text-accent";
  return <p role="status" aria-live="polite" className={`rounded-xl border-2 bg-card p-3 text-xl font-semibold ${cls}`}>{children}</p>;
}
