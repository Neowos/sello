import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { Logo } from "@/components/ui";
import { themeVars } from "@/lib/theme";
import { JoinForm } from "./join-form";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  return (
    <main className="wrap" style={theme}>
      <header className="row between" style={{ paddingTop: 6 }}>
        <Link href={`/${tenant.slug}`} className="strong">← {tenant.name}</Link>
        <Logo tenant={tenant} size={34} />
      </header>

      {!planActive(tenant) ? (
        <div className="card" style={{ marginTop: 24, borderColor: "#fde68a", background: "#fffbeb" }}>
          <b>El programa está en pausa</b>
          <p className="small" style={{ marginTop: 6 }}>
            Estamos renovando la tarjeta de este negocio. Vuelve en unos días.
          </p>
        </div>
      ) : (
        <div className="stack" style={{ marginTop: 20 }}>
          <div>
            <h1>Tu tarjeta de sellos</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              Solo tu nombre. En un toque la tienes en Apple Wallet o Google Wallet.
            </p>
          </div>

          <JoinForm slug={tenant.slug} />

          <div className="card card-flat">
            <b className="small">Lo que ganas</b>
            <p className="small muted" style={{ marginTop: 6 }}>
              Junta {tenant.stamps_required} sellos y llévate <b>{tenant.reward_text}</b>.
              Cada visita suma un sello.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
