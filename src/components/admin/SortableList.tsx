"use client";

import { useRef, useState, useTransition, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { toast } from "@/lib/toast";
import { reorderItems } from "@/app/admin/_actions/reorder";
import { moveItem, type SortableTable } from "@/lib/admin/reorder";

type Item = { id: string; label: string; content: ReactNode };

/**
 * Daftar admin yang urutannya diatur dengan menyeret pegangan ⠿ (mouse/sentuh)
 * atau tombol panah ↑/↓ saat pegangan difokus. Urutan disimpan otomatis ke
 * kolom sort_order lewat Server Action; gagal → kembali ke urutan server.
 */
export function SortableList({ table, items, className = "grid gap-4" }: { table: SortableTable; items: Item[]; className?: string }) {
  const serverKey = items.map((i) => i.id).join(",");
  // Urutan lokal hanya berlaku selama data server belum berubah.
  const [local, setLocal] = useState<{ key: string; ids: string[] } | null>(null);
  const order = local && local.key === serverKey ? local.ids : items.map((i) => i.id);
  const byId = new Map(items.map((i) => [i.id, i]));

  const [dragId, setDragId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const rows = useRef(new Map<string, HTMLLIElement>());
  const startOrder = useRef<string[]>([]);
  // Ref (bukan state) agar event pointer beruntun tidak membaca nilai render lama.
  const dragRef = useRef<{ id: string; order: string[] } | null>(null);

  const save = (next: string[]) => {
    if (next.join(",") === serverKey) return;
    setStatus(null);
    startTransition(async () => {
      const res = await reorderItems({ table, ids: next }).catch(() => ({ ok: false as const, error: "Gagal menyimpan urutan." }));
      if (!res?.ok) {
        setLocal(null);
        const text = res && "error" in res ? res.error : "Gagal menyimpan urutan.";
        setStatus({ ok: false, text });
        toast(`${text} Urutan dikembalikan.`, "error");
      } else setStatus({ ok: true, text: res.message });
    });
  };

  const setOrder = (ids: string[]) => setLocal({ key: serverKey, ids });

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || pending || dragRef.current) return;
    e.preventDefault();
    startOrder.current = order;
    const drag = { id, order };
    dragRef.current = drag;
    setDragId(id);

    // Dengarkan di window, bukan di pegangan: React memindahkan <li> saat urutan
    // berubah, dan elemen yang dipindah kehilangan pointer capture.
    const onMove = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const from = drag.order.indexOf(drag.id);
      // Posisi tujuan = jumlah baris lain yang titik tengahnya ada di atas kursor.
      let to = 0;
      for (const other of drag.order) {
        if (other === drag.id) continue;
        const el = rows.current.get(other);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (ev.clientY > r.top + r.height / 2) to++;
      }
      if (to !== from) {
        drag.order = moveItem(drag.order, from, to);
        setOrder(drag.order);
      }
      // Gulir halaman saat menyeret dekat tepi layar.
      if (ev.clientY < 60) window.scrollBy(0, -12);
      else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const onEnd = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      dragRef.current = null;
      setDragId(null);
      if (drag.order.join(",") !== startOrder.current.join(",")) save(drag.order);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (pending || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    const from = order.indexOf(id);
    const next = moveItem(order, from, from + (e.key === "ArrowUp" ? -1 : 1));
    if (next.join(",") === order.join(",")) return;
    setOrder(next);
    save(next);
    requestAnimationFrame(() => rows.current.get(id)?.querySelector<HTMLButtonElement>("[data-drag-handle]")?.focus());
  };

  if (items.length === 0) return null;

  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted" aria-live="polite">
        {pending ? "Menyimpan urutan…" : status ? <span className={status.ok ? "text-emerald-700" : "text-accent-600"}>{status.text}</span> : "Seret ⠿ untuk mengatur urutan (atau fokus lalu tekan ↑/↓)."}
      </p>
      <ul className={className}>
        {order.map((id, index) => {
          const item = byId.get(id);
          if (!item) return null;
          const dragging = dragId === id;
          return (
            <li
              key={id}
              ref={(el) => {
                if (el) rows.current.set(id, el);
                else rows.current.delete(id);
              }}
              className={`relative min-w-0 rounded-3xl transition-shadow ${dragging ? "z-10 shadow-2xl ring-4 ring-primary/40" : ""}`}
            >
              <button
                type="button"
                data-drag-handle
                aria-label={`Ubah urutan ${item.label} (posisi ${index + 1} dari ${order.length})`}
                title="Seret untuk mengubah urutan"
                className={`absolute right-3 top-3 z-10 grid h-9 w-9 touch-none select-none place-items-center rounded-xl bg-lavender/70 text-lg font-bold text-primary hover:bg-lavender focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
                onPointerDown={(e) => onPointerDown(e, id)}
                onKeyDown={(e) => onKeyDown(e, id)}
              >
                ⠿
              </button>
              {item.content}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
