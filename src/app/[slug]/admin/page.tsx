import { notFound } from "next/navigation";
import Link from "next/link";
import { readSession } from "@/lib/session";
import { getTenantBySlug, planActive, daysLeft } from "@/lib/tenant";
import { db } from "@/lib/supabase";
import { Tabs, Logo, PlanBadge } from "@/components/ui";
import { themeVars } from "@/lib/theme";
import { AdminLogin, AdminDashboard } from "./admin-client";
import type { Promotion } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  return { title: tenant ? `Panel · ${tenant.name}` : "Panel" };
}

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ nuevo?: string; pago?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  const session = await readSession();
  const isOwner = Boolean(session && session.slug === slug && session.role === "owner");

  if (!isOwner) {
    return (
      <main className="wrap" style={theme}>
        <header className="row between" style={{ paddingTop: 6 }}>
          <Link href={`/${tenant.slug}`} className="strong">← {tenant.name}</Link>
          <Logo tenant={tenant} size={34} />
        </header>
        <AdminLogin slug={tenant.slug} name={tenant.name} />
        <Tabs slug={tenant.slug} active="admin" />
      </main>
    );
  }

  // --- Datos del panel -----------------------------------------------------
  const [{ data: statsRaw }, { data: promosRaw }] = await Promise.all([
    db().rpc("tenant_stats", { p_tenant_id: tenant.id }),
    db()
      .from("promotions")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const raw = (statsRaw ?? {}) as {
    customers?: number;
    stamps_today?: number;
    pending_rewards?: number;
  };

  const stats = {
    customers: Number(raw.customers ?? 0),
    stampsToday: Number(raw.stamps_today ?? 0),
    pendingRewards: Number(raw.pending_rewards ?? 0),
  };

  return (
    <main className="wrap" style={theme}>
      <header className="row between" style={{ paddingTop: 6 }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo tenant={tenant} size={38} />
          <div>
            <div className="eyebrow">PANEL DEL DUEÑO</div>
            <strong style={{ fontSize: "0.98rem" }}>{tenant.name}</strong>
          </div>
        </div>
        <PlanBadge tenant={tenant} />
      </header>

      <AdminDashboard
        tenant={{
          slug: tenant.slug,
          name: tenant.name,
          reward_text: tenant.reward_text,
          stamps_required: tenant.stamps_required,
          category: tenant.category,
          address: tenant.address,
          hours: tenant.hours,
          phone: tenant.phone,
          primary_color: tenant.primary_color,
          accent_color: tenant.accent_color,
          plan_expires_at: tenant.plan_expires_at,
          days_left: daysLeft(tenant),
          plan_active: planActive(tenant),
          plan_status: tenant.plan_status,
          last_push_at: tenant.last_push_at,
        }}
        stats={stats}
        promotions={(promosRaw ?? []) as Promotion[]}
        justBorn={query.nuevo === "1"}
        paymentStatus={query.pago ?? null}
        stripeReady={Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID)}
      />

      <Tabs slug={tenant.slug} active="admin" />
    </main>
  );
}
