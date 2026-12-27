"use client";

/*
 * Pemuat lazy adegan ThreeUI. Tiap adegan membawa three versinya sendiri (r128, r149)
 * atau berjalan di iframe, jadi hanya diunduh saat langkahnya dibuka.
 */
import dynamic from "next/dynamic";

export const WarpField = dynamic(() => import("./threeui/warp-field/WarpFieldBackground").then((m) => m.WarpFieldBackground), { ssr: false });
export const TempleNight = dynamic(() => import("./threeui/temple-night/TempleNightScene").then((m) => m.TempleNightScene), { ssr: false });
export const StarPortal = dynamic(() => import("./threeui/star-portal/NeuformIsolatedEffects").then((m) => m.StarPortalWithSource), { ssr: false });
