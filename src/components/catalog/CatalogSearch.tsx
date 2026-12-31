"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type KeyboardEvent } from "react";
import { searchTemplates, type SearchableTemplate } from "@/lib/catalog-search";

export type SearchItem = SearchableTemplate & { slug: string };

const MAX_SUGGESTIONS = 5;

/**
 * Kolom cari katalog dengan saran template saat mengetik (tahan typo).
 * Tanpa JavaScript tetap berfungsi sebagai form GET biasa.
 */
export function CatalogSearch({ items, query, category }: { items: SearchItem[]; query: string; category?: string }) {
  const router = useRouter();
  const listId = useId();
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const suggestions = open && text.trim().length >= 2 ? searchTemplates(items, { query: text }).results.slice(0, MAX_SUGGESTIONS) : [];
  const optionId = (i: number) => `${listId}-${i}`;

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" && suggestions.length) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length) {
      e.preventDefault();
      // -1 berarti kembali ke kolom cari, tanpa saran terpilih.
      const slots = suggestions.length + 1;
      setActive((i) => ((i + 1 + (e.key === "ArrowDown" ? 1 : -1) + slots) % slots) - 1);
    } else if (e.key === "Enter" && suggestions[active]) {
      e.preventDefault();
      setOpen(false);
      router.push(`/template/${suggestions[active].slug}`);
    }
  };

  return (
    <form action="/katalog" method="get" role="search" className="flex gap-2">
      {category ? <input type="hidden" name="kategori" value={category} /> : null}
      <label htmlFor="q" className="sr-only">
        Cari template
      </label>
      <div
        className="relative min-w-0 flex-1"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <input
          id="q"
          name="q"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls={listId}
          aria-activedescendant={suggestions[active] ? optionId(active) : undefined}
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          placeholder="Cari: pernikahan, ulang tahun, rindu…"
          className="field"
          maxLength={80}
        />
        <div
          id={listId}
          role="listbox"
          aria-label="Saran template"
          hidden={!suggestions.length}
          className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-lavender"
        >
          {suggestions.map((t, i) => (
            <Link
              key={t.slug}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              href={`/template/${t.slug}`}
              className={`block rounded-xl px-3 py-2 hover:bg-lavender/60 ${i === active ? "bg-lavender/60" : ""}`}
            >
              <span className="block font-bold text-ink">{t.name}</span>
              <span className="block text-xs text-muted">{t.category.name}</span>
            </Link>
          ))}
        </div>
      </div>
      <button type="submit" className="btn btn-primary shrink-0">
        Cari
      </button>
    </form>
  );
}
