"use client";

import { useEffect, useState } from "react";

/** Botón de tema claro/oscuro del sistema visual (Stitch). */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("stitch-theme") === "dark";
      setDark(saved);
      document.documentElement.classList.toggle("dark", saved);
    } catch {
      /* noop */
    }
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("stitch-theme", next ? "dark" : "light");
    } catch {
      /* noop */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      aria-pressed={dark}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 text-light-on-primary transition-colors duration-state-change ${className}`}
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        {dark ? "light_mode" : "dark_mode"}
      </span>
    </button>
  );
}
