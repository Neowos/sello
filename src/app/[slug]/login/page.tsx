"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError(null);
    setLoading(true);

    // Credenciales de demo con tipos explícitos
    const demoUsers: Record<string, { password: string; role: string }> = {
      "cliente@test.com": { password: "123456", role: "cliente" },
      "negocio@test.com": { password: "123456", role: "negocio" },
      "admin@test.com": { password: "123456", role: "admin" },
    };

    const user = demoUsers[email];

    if (!user) {
      setError("Usuario no encontrado. ¿Te has registrado?");
      setLoading(false);
      return;
    }

    if (user.password !== password) {
      setError("Contraseña incorrecta.");
      setLoading(false);
      return;
    }

    // Guardar sesión
    localStorage.setItem("sistema_sello_session", JSON.stringify({
      role: user.role,
      email: email,
    }));

    // Redirigir según role
    if (user.role === "admin") {
      router.push("/admin-admin/admin");
    } else if (user.role === "negocio") {
      router.push("/negocio-test");
    } else {
      router.push("/");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-crimson to-brand-plum text-white">
      <div className="min-h-[884px] flex flex-col lg:grid lg:grid-cols-12 bg-gradient-to-br from-brand-crimson to-brand-plum lg:bg-none lg:bg-light-surface dark:lg:bg-dark-surface">
        <aside className="lg:col-span-5 lg:bg-gradient-to-br lg:from-brand-crimson lg:to-brand-plum p-6">
          <h1 className="text-2xl font-bold text-white">Tarjetas de Sellos</h1>
          <p className="text-white/80">Recompensas por visitas</p>
        </aside>
        <main className="p-6">
          <form onSubmit={e => { e.preventDefault(); handleLogin(); }} className="bg-white/10 border border-white/20 rounded-xl p-6 max-w-md">
            <div className="flex flex-col gap-3">
              <input 
                type="email" 
                placeholder="correo@ejemplo.com" 
                className="border rounded p-2"
                required
              />
              <input 
                type="password" 
                placeholder="••••••••" 
                className="border rounded p-2"
                required
              />
              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-brand-crimson to-brand-plum text-white py-2 rounded mt-3"
              >
                Iniciar sesión
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
