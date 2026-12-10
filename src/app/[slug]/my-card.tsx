"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { colsVar } from "@/lib/theme";

interface CardState {
  serial: string;
  short_code: string;
  customer: string;
  stamps: number;
  rewards: number;
  required: number;
}

/** Muestra la tarjeta guardada en este teléfono (localStorage). */
export function MyCard({
  slug,
  required,
  rewardText,
}: {
  slug: string;
  required: number;
  rewardText: string;
}) {
  const [card, setCard] = useState<CardState | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const serial = localStorage.getItem(`sello:${slug}`);
    if (!serial) {
      setChecked(true);
      return;
    }
    fetch(`/api/cards?slug=${encodeURIComponent(slug)}&serial=${encodeURIComponent(serial)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.ok) setCard(json as CardState);
      })
      .catch(() => null)
      .finally(() => setChecked(true));
  }, [slug]);

  if (!checked || !card) return null;

  const cols = required > 10 ? 5 : 4;

  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="row between">
        <div>
          <div className="eyebrow">TU TARJETA</div>
          <strong>{card.customer}</strong>
        </div>
        <span className="badge badge-brand">
          {card.stamps}/{card.required}
        </span>
      </div>

      <div
        className="stamp-grid"
        style={colsVar(cols, { marginTop: 12 })}
      >
        {Array.from({ length: card.required }).map((_, i) => (
          <div key={i} className={`stamp ${i < card.stamps ? "on" : ""}`}>
            {i < card.stamps ? "✓" : i + 1}
          </div>
        ))}
      </div>

      {card.rewards > 0 ? (
        <p className="small strong" style={{ marginTop: 12, color: "var(--ok)" }}>
          🎁 Tienes {card.rewards} premio(s): {rewardText}
        </p>
      ) : (
        <p className="small muted" style={{ marginTop: 12 }}>
          Te faltan {Math.max(0, card.required - card.stamps)} sellos para tu premio.
        </p>
      )}

      <Link href={`/${slug}/tarjeta/${card.serial}`} className="btn btn-soft btn-sm" style={{ marginTop: 12, width: "100%" }}>
        Abrir mi tarjeta completa
      </Link>
    </div>
  );
}
