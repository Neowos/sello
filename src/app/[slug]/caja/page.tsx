import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { optionalStaffSession } from "@/lib/auth";
import { Logo, Tabs } from "@/components/ui";
import { themeVars } from "@/lib/theme";
import { Caja } from "./caja-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  return { title: tenant ? `Caja · ${tenant.name}` : "Caja" };
}

export default async function CajaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const session = await optionalStaffSession(slug);
  const active = planActive(tenant);

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  return (
    <main className="wrap" style={theme}>
      <header className="row between" style={{ paddingTop: 6 }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo tenant={tenant} size={36} />
          <div>
            <div className="eyebrow">CAJA</div>
            <strong style={{ fontSize: "0.95rem" }}>{tenant.name}</strong>
          </div>
        </div>
        <Link href={`/${tenant.slug}`} className="btn btn-sm btn-ghost">
          Salir
        </Link>
      </header>

      {!active ? (
        <div className="card" style={{ marginTop: 22, borderColor: "#fecaca", background: "#fef2f2" }}>
          <b>Programa en pausa</b>
          <p className="small" style={{ marginTop: 6 }}>
            No se pueden sumar sellos hasta que el dueño renueve el plan.
          </p>
        </div>
      ) : (
        <Caja
          slug={tenant.slug}
          required={tenant.stamps_required}
          reward={tenant.reward_text}
          unlocked={Boolean(session)}
          role={session?.role ?? null}
        />
      )}

      <Tabs slug={tenant.slug} active="caja" />
    </main>
  );
}
