import { siteUrl } from "@brand";
import { buildQrSvg, DEFAULT_QR_CONFIG } from "@/lib/qr";
import { QR_SHAPES } from "@/lib/qr-shapes";

const COLORS = ["#A33322", "#1E1E1E"];

/** Contoh QR untuk beranda, mis. /api/qr-contoh/heart.svg. QR-nya asli dan membuka katalog. */
export async function GET(_request: Request, { params }: RouteContext<"/api/qr-contoh/[berkas]">) {
  const { berkas } = await params;
  const index = QR_SHAPES.findIndex((shape) => `${shape}.svg` === berkas);
  const shape = QR_SHAPES[index];
  if (!shape) return new Response("Tidak ditemukan", { status: 404 });
  const svg = buildQrSvg(`${siteUrl()}/katalog`, { ...DEFAULT_QR_CONFIG, shape, style: index % 2 ? "rounded" : "dots", fg: COLORS[index % 2]!, bg: "#FBF5EC", frame: "none", logo: false });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
}
