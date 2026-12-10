import { notFound } from "next/navigation";
import Link from "next/link";
import { readSession } from "@/lib/session";
import { getTenantBySlug, planActive, daysLeft } from "@/lib/tenant";
import { db } from "@/lib/supabase";
import { Tabs, Logo } from "@/components/ui";
import { themeVars } from "@/lib/theme";
import { AdminLogin, AdminDashboard } from "./admin-client";
import { AdminHeader } from "./admin-header";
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
      <div
        className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased"
        style={theme}
      >
        <header className="border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95">
          <div className="max-w-3xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
            <Link
              href={`/${tenant.slug}`}
              className="inline-flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
              <span className="font-label text-label-lg truncate">{tenant.name}</span>
            </Link>
            <Logo tenant={tenant} size={34} />
          </div>
        </header>
        <main className="flex-1 w-full max-w-3xl mx-auto px-5 py-8">
          <AdminLogin slug={tenant.slug} name={tenant.name} />
        </main>
        <Tabs slug={tenant.slug} active="admin" />
      </div>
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
    <div
      className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased"
      style={theme}
    >
      <AdminHeader
        slug={tenant.slug}
        name={tenant.name}
        planStatus={tenant.plan_status}
        daysLeft={daysLeft(tenant)}
        active={planActive(tenant)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-6 lg:py-8">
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
        />
      </main>

      <Tabs slug={tenant.slug} active="admin" />
    </div>
  );
}
