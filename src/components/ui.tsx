/**
 * Piezas visuales reutilizables (server-safe: no usan estado).
 */
import Link from "next/link";
import type { Tenant } from "@/lib/types";
import { colsVar } from "@/lib/theme";

export function Logo({ tenant, size = 46 }: { tenant: Pick<Tenant, "name" | "logo_url" | "primary_color">; size?: number }) {
  if (tenant.logo_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={tenant.logo_url}
        alt={tenant.name}
        className="logo-img"
        style={{ height: size, width: "auto" }}
      />
    );
  }
  return (
    <div className="logo-fallback" style={{ width: size, height: size }}>
      {tenant.name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

export function StampGrid({
  stamps,
  required,
  columns,
}: {
  stamps: number;
  required: number;
  columns?: number;
}) {
  const cols = columns ?? (required > 10 ? 5 : 4);
  return (
    <div className="stamp-grid" style={colsVar(cols)}>
      {Array.from({ length: required }).map((_, i) => (
        <div key={i} className={`stamp ${i < stamps ? "on" : ""}`}>
          {i < stamps ? "✓" : i + 1}
        </div>
      ))}
    </div>
  );
}

export function PlanBadge({ tenant }: { tenant: Pick<Tenant, "plan_expires_at"> }) {
  const days = Math.ceil((new Date(tenant.plan_expires_at).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return <span className="badge badge-danger">Plan vencido</span>;
  if (days <= 15) return <span className="badge badge-warn">Vence en {days} días</span>;
  return <span className="badge badge-ok">Activo · {days} días</span>;
}

export function Tabs({ slug, active }: { slug: string; active: "public" | "caja" | "admin" }) {
  return (
    <nav className="tabbar">
      <Link className={`tab ${active === "public" ? "active" : ""}`} href={`/${slug}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
        </svg>
        Mi negocio
      </Link>
      <Link className={`tab ${active === "caja" ? "active" : ""}`} href={`/${slug}/caja`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 7h16v13H4z" />
          <path d="M8 7V4h8v3" />
          <path d="M4 12h16" />
        </svg>
        Caja
      </Link>
      <Link className={`tab ${active === "admin" ? "active" : ""}`} href={`/${slug}/admin`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
        Panel
      </Link>
    </nav>
  );
}
