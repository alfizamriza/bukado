import { formatDateWib } from "@/lib/format";
import type { ProjectAccess } from "@/lib/projects/access";

/** Label & warna status projek (dashboard user & admin). */
export function accessBadge(a: ProjectAccess): { label: string; detail?: string; className: string } {
  switch (a.state) {
    case "ready":
      return {
        label: "Siap diedit",
        detail: `${a.pendingDays} hari mulai dihitung saat publish${a.startsBy ? ` (paling lambat ${formatDateWib(a.startsBy)})` : ""}`,
        className: "bg-sun/30 text-ink",
      };
    case "active":
      return {
        label: "Aktif",
        detail: `sampai ${formatDateWib(a.activeUntil)}${a.autoStarted ? " · dimulai otomatis" : ""}`,
        className: "bg-emerald-100 text-emerald-900",
      };
    case "lifetime":
      return { label: "Selamanya", className: "bg-emerald-100 text-emerald-900" };
    case "expired":
      return { label: "Berakhir", detail: `sejak ${formatDateWib(a.activeUntil)}`, className: "bg-lavender text-muted" };
    case "disabled":
      return { label: "Dinonaktifkan", className: "bg-accent/20 text-ink" };
    case "unpaid":
      return { label: "Menunggu pembayaran", className: "bg-lavender text-muted" };
  }
}
