import { ArrowLeft, Sun } from "lucide-react";
import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <section className="rounded-[var(--radius-card)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-info-bg text-info-fg">
          <Sun className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-ink">Página no encontrada</h1>
          <p className="text-sm text-ink-muted">
            La dirección que abriste no existe o ya no está disponible.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-action px-4 py-2 text-sm font-semibold text-white hover:bg-action-hover"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ir al catálogo</span>
        </Link>
      </section>
    </div>
  );
}
