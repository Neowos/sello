import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { getTenantBySlug } from "@/lib/tenant";
import { env } from "@/lib/env";
import { themeVars } from "@/lib/theme";
import { Poster } from "./poster";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cartel QR para imprimir" };

export default async function CartelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const theme = themeVars(tenant.primary_color, tenant.accent_color);
  const url = `${env.appUrl}/${tenant.slug}/unirse`;

  // El QR se genera en el servidor: el cliente solo recibe una imagen.
  const qr = await QRCode.toDataURL(url, {
    width: 900,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#14181f", light: "#ffffff" },
  });

  return (
    <main className="wrap" style={theme}>
      <div className="no-print row between" style={{ paddingTop: 6, marginBottom: 16 }}>
        <Link href={`/${tenant.slug}/admin`} className="strong">← Panel</Link>
        <Link href={`/${tenant.slug}`} className="small muted">Ver vitrina</Link>
      </div>

      <Poster
        slug={tenant.slug}
        name={tenant.name}
        reward={tenant.reward_text}
        required={tenant.stamps_required}
        logoUrl={tenant.logo_url}
        url={url}
        qr={qr}
      />
    </main>
  );
}
