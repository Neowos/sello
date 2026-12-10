import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Paquetes nativos que NO deben pasar por el bundler de Next.
  // @napi-rs/canvas se usa para dibujar las imágenes del pase de Apple.
  serverExternalPackages: ["@napi-rs/canvas", "passkit-generator"],

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.supabase.in" },
    ],
  },

  // Cabeceras de seguridad para todo el sitio.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
