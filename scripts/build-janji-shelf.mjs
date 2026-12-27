#!/usr/bin/env node
/*
 * Builds public/janji-tahun-baru/shelf.html from the authored ThreeUI "Complete Shelf" page
 * (src/templates/janji-tahun-baru/threeui/complete-shelf/complete-shelf-v2.html).
 *
 * The renderer, geometry, materials, lighting, interactions and styles stay exactly as
 * authored. The changes, approved by the owner, are content and hosting only:
 *   - three r165 and its addons load from a local copy instead of jsDelivr;
 *   - the walnut texture loads from a local copy; the tool cover atlas is not loaded
 *     (the authored procedural covers are used, titled with each month);
 *   - BOOKS comes from the gift (one book per month) through postMessage from the host
 *     page; each month reuses an authored palette, motif and proportions;
 *   - the sample "plate" pages show the gift's photos when present;
 *   - visible English copy is translated to Indonesian and the "Working Volumes"
 *     branding is replaced by the gift's own heading.
 *
 * Every replacement must match exactly once, so a changed source fails loudly.
 * Run: node scripts/build-janji-shelf.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const SRC = "src/templates/janji-tahun-baru/threeui/complete-shelf/complete-shelf-v2.html";
const OUT = "public/janji-tahun-baru/shelf.html";

let html = readFileSync(SRC, "utf8");

function replaceOnce(from, to) {
  const count = html.split(from).length - 1;
  if (count !== 1) throw new Error(`Expected exactly one match (found ${count}): ${from.slice(0, 80)}`);
  html = html.replace(from, () => to);
}
function replaceAll(from, to, expected) {
  const count = html.split(from).length - 1;
  if (count !== expected) throw new Error(`Expected ${expected} matches (found ${count}): ${from.slice(0, 80)}`);
  html = html.split(from).join(to);
}

/* ---------------------------------------------------------------- hosting */
replaceOnce('"three": "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js"', '"three": "./vendor/build/three.module.js"');
replaceOnce('"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/"', '"three/addons/": "./vendor/jsm/"');
replaceOnce(
  'const WOOD_TEXTURE_DATA = "https://ublctyddhtbgaersvxxb.supabase.co/storage/v1/object/public/threeui-media/scene-images/embedded/f64eba8c9996b77873bbd70424769bc2c399a8a5c1e2d28ecea2673728118f9f.webp";',
  'const WOOD_TEXTURE_DATA = "./wood.webp";',
);
replaceOnce("coverAtlasImage.src = COVER_ATLAS_DATA;", "/* Bukado: the tool cover atlas is not loaded; month covers use the authored procedural cover. */");
replaceOnce(
  `      try {
        await coverAtlasImage.decode();
        coverAtlasReady = true;
      } catch (error) {
        coverAtlasReady = false;
      }`,
  `      coverAtlasReady = false;`,
);

/* ------------------------------------------------------------ month books */
replaceOnce("    const BOOKS = [", "    const AUTHORED_BOOKS = [");
replaceOnce(
  "    const COVER_ATLAS_DATA =",
  `    /* Bukado: one book per month, sent by the host page. Each month borrows an authored
       volume's palette, motif and proportions so the shelf keeps its designed rhythm. */
    const BUKADO_MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const BUKADO_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    let BUKADO_HEADER = "MOMENT KITA";
    let BOOKS = [];
    function buildMonthBooks(payload) {
      BUKADO_HEADER = String(payload.header || "Moment kita").toUpperCase();
      return payload.months.map((month, index) => {
        const base = AUTHORED_BOOKS[index % AUTHORED_BOOKS.length];
        const monthIndex = Math.min(11, Math.max(0, Number(month.month) - 1));
        const name = BUKADO_MONTHS[monthIndex];
        const title = String(month.title || name);
        const story = String(month.story || "");
        return {
          ...base,
          id: \`bulan-\${monthIndex + 1}\`,
          title: name,
          roman: BUKADO_ROMAN[monthIndex],
          discipline: \`Bulan \${String(monthIndex + 1).padStart(2, "0")}\`,
          note: title,
          deck: story || title,
          binding: name,
          format: \`\${month.photos.length} foto\`,
          theme: payload.footer || "",
          motif: title,
          paletteLabel: title,
          chapters: [title, "Momen", "Kenangan"],
          photos: month.photos,
          seed: base.seed + monthIndex
        };
      });
    }
    function loadPhoto(url) {
      return new Promise((resolve) => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.decoding = "async";
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = url;
      });
    }
    async function loadMonthPhotos(books) {
      const lists = await Promise.all(books.map((book) => Promise.all(book.photos.map(loadPhoto))));
      books.forEach((book, index) => { book.photoImages = lists[index].filter(Boolean); });
    }
    function drawMonthPhoto(ctx, image, width, top, height) {
      const frameX = 54;
      const frameWidth = width - 108;
      const scale = Math.max(frameWidth / image.width, height / image.height);
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, top, frameWidth, height);
      ctx.clip();
      ctx.globalAlpha = 1;
      ctx.drawImage(image, frameX + (frameWidth - drawWidth) / 2, top + (height - drawHeight) / 2, drawWidth, drawHeight);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1;
      ctx.strokeRect(frameX - 0.5, top - 0.5, frameWidth + 1, height + 1);
      ctx.restore();
    }

    const COVER_ATLAS_DATA =`,
);

/* Plates: photo 1 on page 3, photo 2 on page 5, photo 3 on page 7; authored art otherwise. */
replaceOnce(
  `          ctx.fillText("PLATE 01  /  SYSTEM MOTIF", 54, 146);
          ctx.save();
          ctx.globalAlpha = 0.58;
          drawMotif(ctx, { ...book, foil: ink }, logicalWidth, logicalHeight * 0.92);
          ctx.restore();`,
  `          ctx.fillText("FOTO 01", 54, 146);
          if (book.photoImages?.[0]) {
            drawMonthPhoto(ctx, book.photoImages[0], logicalWidth, 176, 440);
          } else {
            ctx.save();
            ctx.globalAlpha = 0.58;
            drawMotif(ctx, { ...book, foil: ink }, logicalWidth, logicalHeight * 0.92);
            ctx.restore();
          }`,
);
replaceOnce(
  `          ctx.fillText(\`NOTES  /  \${book.chapters[1].toUpperCase()}\`, 54, 138);
          ctx.globalAlpha = 0.44;
          for (let column = 0; column < 2; column += 1) {`,
  `          ctx.fillText(book.photoImages?.[1] ? "FOTO 02" : \`CATATAN  /  \${book.chapters[1].toUpperCase()}\`, 54, 138);
          ctx.globalAlpha = 0.44;
          if (book.photoImages?.[1]) drawMonthPhoto(ctx, book.photoImages[1], logicalWidth, 168, 460);
          else for (let column = 0; column < 2; column += 1) {`,
);
replaceOnce(
  `          ctx.fillText("PLATE 02  /  TECHNICAL SYSTEM", 54, 146);
          ctx.save();`,
  `          ctx.fillText(book.photoImages?.[2] ? "FOTO 03" : "KENANGAN", 54, 146);
          if (book.photoImages?.[2]) drawMonthPhoto(ctx, book.photoImages[2], logicalWidth, 176, 440);
          else {
          ctx.save();`,
);
replaceOnce(
  `            ctx.lineTo(Math.cos(angle) * 176, Math.sin(angle) * 176);
            ctx.stroke();
          }
          ctx.restore();`,
  `            ctx.lineTo(Math.cos(angle) * 176, Math.sin(angle) * 176);
            ctx.stroke();
          }
          ctx.restore();
          }`,
);

/* ------------------------------------------------------------------ copy */
replaceAll("`WORKING VOLUMES  /  ${book.roman}`", "`${BUKADO_HEADER}  /  ${book.roman}`", 3);
replaceOnce("`WORKING VOLUMES  /  ${pad(index)}`", "`${BUKADO_HEADER}  /  ${pad(index)}`");
replaceAll("ctx.fillText(`CHAPTER ${pad(chapterIndex + 1)}`, 54, 166);", "ctx.fillText(`BAGIAN ${pad(chapterIndex + 1)}`, 54, 166);", 1);
replaceOnce('ctx.fillText("CHAPTER 03", 54, 166);', 'ctx.fillText("BAGIAN 03", 54, 166);');
replaceOnce('ctx.fillText("COLOPHON", 54, 164);', 'ctx.fillText("PENUTUP", 54, 164);');
replaceOnce(
  "`${book.binding}. ${book.format}. Conceived as an original editorial study for Working Volumes.`",
  "`${book.note}. ${book.deck}`",
);
replaceOnce("`SPECIMEN ${book.roman} / ${book.seed}  ·  IMAGINED EDITION`", "`${book.binding.toUpperCase()}  ·  ${book.format.toUpperCase()}`");
replaceOnce(
  `        "Title page",
        \`\${book.chapters[0]} · Plate\`,
        \`\${book.chapters[1]} · Notes\`,
        \`\${book.chapters[2]} · System\`,
        "Colophon"`,
  `        "Halaman judul",
        "Cerita · Foto 1",
        "Momen · Foto 2",
        "Kenangan · Foto 3",
        "Penutup"`,
);
replaceOnce('pageLabel.textContent = readingOpen ? labels[currentSpread] : "Closed";', 'pageLabel.textContent = readingOpen ? labels[currentSpread] : "Tertutup";');
replaceOnce(': "Click book to open";', ': "Ketuk buku untuk membuka";');
replaceOnce('toggleBookButton.textContent = readingOpen ? "Close book" : "Open book";', 'toggleBookButton.textContent = readingOpen ? "Tutup buku" : "Buka buku";');
replaceOnce(
  `        ? "Drag pages · Drag cover to close · Background to orbit"
        : "Drag cover or click once to open · Background to orbit";`,
  `        ? "Geser halaman · Geser sampul untuk menutup · Geser latar untuk memutar"
        : "Geser sampul atau ketuk sekali untuk membuka · Geser latar untuk memutar";`,
);
replaceOnce('          ? "Previous sample page"\n          : `Previous sample page: ${labels[currentSpread - 1]}`', '          ? "Halaman sebelumnya"\n          : `Halaman sebelumnya: ${labels[currentSpread - 1]}`');
replaceOnce('          ? "Next sample page"\n          : `Next sample page: ${labels[currentSpread + 1]}`', '          ? "Halaman berikutnya"\n          : `Halaman berikutnya: ${labels[currentSpread + 1]}`');
replaceOnce("liveRegion.textContent = `Page ${currentSpread + 1} of ${SPREAD_COUNT}: ${labels[currentSpread]}.`;", "liveRegion.textContent = `Halaman ${currentSpread + 1} dari ${SPREAD_COUNT}: ${labels[currentSpread]}.`;");
replaceOnce("`Select volume ${index + 1}: ${book.title}`", "`Pilih bulan ${index + 1}: ${book.title}`");
replaceOnce("`Selected volume ${selectedIndex + 1} of ${BOOKS.length}: ${book.title}. ${book.note}`", "`Bulan ${selectedIndex + 1} dari ${BOOKS.length}: ${book.title}. ${book.note}`");
replaceOnce("`${activeBook.data.title} opened to its title page. Drag a page horizontally or use the arrow controls to read.`", "`Buku ${activeBook.data.title} terbuka di halaman judul. Geser halaman atau pakai tombol panah untuk membaca.`");
replaceOnce("`${activeBook.data.title} closed. Drag the cover, click the book, or use Open book to begin reading.`", "`Buku ${activeBook.data.title} ditutup. Geser sampul, ketuk buku, atau pakai Buka buku untuk membaca.`");
replaceOnce("`Opening a closed copy of ${activeBook.data.title}. Drag the cover, click the book, or use Open book to begin reading.`", "`Membuka buku ${activeBook.data.title}. Geser sampul, ketuk buku, atau pakai Buka buku untuk membaca.`");
replaceOnce("`Returning ${activeBook.data.title} to the shelf.`", "`Mengembalikan ${activeBook.data.title} ke rak.`");
replaceOnce("`${BOOKS[selectedIndex].title} returned to the shelf.`", "`${BOOKS[selectedIndex].title} kembali ke rak.`");
replaceOnce("`Inspection view reset for ${BOOKS[selectedIndex].title}.`", "`Tampilan ${BOOKS[selectedIndex].title} diatur ulang.`");
replaceOnce('detailEyebrow.textContent = `Volume ${book.roman} · ${book.discipline}`;', 'detailEyebrow.textContent = `${book.discipline} · ${book.title}`;');
replaceOnce(
  'showFallback("WebGL is unavailable in this browser. The complete static catalog remains available.");',
  'showFallback("Browser ini tidak mendukung WebGL. Daftar bulan tetap bisa dibaca.");',
);
replaceOnce(
  'showFallback("The interactive shelf could not be prepared. The complete static catalog remains available.");',
  'showFallback("Rak buku belum bisa disiapkan. Daftar bulan tetap bisa dibaca.");',
);

/* Static markup. */
replaceOnce('<header class="editorial-header" aria-label="Collection">', '<header class="editorial-header" aria-label="Moment kita">');
replaceOnce("<strong>Working Volumes</strong>", '<strong id="bukado-header">Moment kita</strong>');
replaceOnce("<span>Seven field guides for making</span>", '<span id="bukado-subheader">Setahun kita, bulan demi bulan</span>');
replaceOnce("<span>Edition 02 · 2026</span>", '<span id="bukado-year">2026</span>');
replaceOnce('<span id="pointer-label-index">Volume 01</span>', '<span id="pointer-label-index">Bulan 01</span>');
replaceOnce('<strong id="pointer-label-title">Codex</strong>', '<strong id="pointer-label-title"></strong>');
replaceOnce('aria-label="Shelf navigation"', 'aria-label="Navigasi rak"');
replaceOnce('<span class="counter" id="counter">01 / 07</span>', '<span class="counter" id="counter"></span>');
replaceOnce('<h1 class="selection__title" id="selection-title">Codex</h1>', '<h1 class="selection__title" id="selection-title"></h1>');
replaceOnce('<p class="selection__note" id="selection-note">Precise intent, translated into tested systems.</p>', '<p class="selection__note" id="selection-note"></p>');
replaceOnce('aria-label="Previous volume"', 'aria-label="Bulan sebelumnya"');
replaceOnce('<button class="text-button" id="inspect" type="button">Open</button>', '<button class="text-button" id="inspect" type="button">Buka</button>');
replaceOnce('aria-label="Next volume"', 'aria-label="Bulan berikutnya"');
replaceOnce('aria-label="Volume index"', 'aria-label="Daftar bulan"');
replaceOnce('aria-label="Choose a volume"', 'aria-label="Pilih bulan"');
replaceOnce('<p class="microcopy">Wheel · arrows · select</p>', '<p class="microcopy">Geser · panah · pilih</p>');
replaceOnce('aria-label="Return volume to shelf"', 'aria-label="Kembalikan buku ke rak"');
replaceOnce('<p class="eyebrow" id="detail-eyebrow">Volume I · Agentic craft</p>', '<p class="eyebrow" id="detail-eyebrow"></p>');
replaceOnce('<h2 class="detail-title" id="detail-title">Codex</h2>', '<h2 class="detail-title" id="detail-title"></h2>');
replaceOnce(
  `<p class="detail-deck" id="detail-deck">
        A field manual for turning clear intent into working software, with verification treated as part of the craft.
      </p>`,
  '<p class="detail-deck" id="detail-deck"></p>',
);
replaceOnce("<dt>Binding</dt>", "<dt>Bulan</dt>");
replaceOnce('<dd id="detail-binding">Evergreen cloth · antique brass foil</dd>', '<dd id="detail-binding"></dd>');
replaceOnce("<dt>Format</dt>", "<dt>Foto</dt>");
replaceOnce('<dd id="detail-format">148 × 216 mm · imagined edition</dd>', '<dd id="detail-format"></dd>');
replaceOnce("<dt>Theme</dt>", "<dt>Catatan</dt>");
replaceOnce('<dd id="detail-theme">Intent into implementation</dd>', '<dd id="detail-theme"></dd>');
replaceOnce("<dt>Motif</dt>", "<dt>Judul</dt>");
replaceOnce('<dd id="detail-motif">Nested brackets</dd>', '<dd id="detail-motif"></dd>');
replaceOnce('aria-label="Browse sample pages"', 'aria-label="Halaman buku"');
replaceOnce('aria-label="Previous sample page" disabled', 'aria-label="Halaman sebelumnya" disabled');
replaceOnce('<strong id="page-label">Closed</strong>', '<strong id="page-label">Tertutup</strong>');
replaceOnce('<span id="page-counter">Click book to open</span>', '<span id="page-counter">Ketuk buku untuk membuka</span>');
replaceOnce('aria-label="Next sample page" disabled', 'aria-label="Halaman berikutnya" disabled');
replaceOnce('<p class="microcopy">Drag cover or click once to open · Background to orbit</p>', '<p class="microcopy">Geser sampul atau ketuk sekali untuk membuka · Geser latar untuk memutar</p>');
replaceOnce('aria-pressed="false">Open book</button>', 'aria-pressed="false">Buka buku</button>');
replaceOnce('id="reset-view" type="button">Reset view</button>', 'id="reset-view" type="button">Atur ulang</button>');
replaceOnce("<p>Binding the collection</p>", "<p>Menjilid kenangan</p>");

/* Static fallback: the month list replaces the seven tool cards. */
const fallbackStart = html.indexOf('<section class="static-fallback"');
const fallbackEnd = html.indexOf("</section>", fallbackStart) + "</section>".length;
if (fallbackStart < 0 || fallbackEnd < fallbackStart) throw new Error("static fallback not found");
html =
  html.slice(0, fallbackStart) +
  `<section class="static-fallback" id="static-fallback" aria-labelledby="fallback-title" hidden>
      <div class="fallback__header">
        <div>
          <p class="fallback__kicker">Moment kita</p>
          <h2 id="fallback-title">Setahun kita, bulan demi bulan.</h2>
        </div>
        <p class="fallback__status" id="fallback-status"></p>
      </div>
      <div class="fallback__grid" id="fallback-grid" aria-label="Daftar bulan"></div>
    </section>` +
  html.slice(fallbackEnd);

/* Document metadata. */
html = html.replace(/<title>[^<]*<\/title>/, "<title>Moment kita</title>");
replaceOnce('<html lang="en">', '<html lang="id">');
replaceOnce(
  'content="Working Volumes is an original interactive Three.js library of seven tactile field guides for contemporary creative tools."',
  'content="Rak buku kenangan, satu buku untuk setiap bulan."',
);

/* -------------------------------------------------------------- start-up */
replaceOnce('ctx.fillText("AN IMAGINED EDITION", 700, 1080);', 'ctx.fillText("EDISI KENANGAN", 700, 1080);');
replaceOnce(
  `    initialize().catch(() => {`,
  `    /* Bukado: wait for the gift's months from the host page (same origin only). */
    function renderFallbackGrid() {
      const grid = document.getElementById("fallback-grid");
      if (!grid) return;
      grid.replaceChildren(...BOOKS.map((book) => {
        const card = document.createElement("article");
        card.className = "fallback-book";
        card.style.setProperty("--book-color", book.color);
        card.style.setProperty("--book-foil", book.foil);
        card.style.setProperty("--book-height", \`\${Math.round(book.height * 245)}px\`);
        const label = document.createElement("span");
        label.textContent = book.discipline;
        const title = document.createElement("strong");
        title.textContent = book.title;
        card.append(label, title);
        return card;
      }));
    }
    const bukadoData = new Promise((resolve) => {
      function onMessage(event) {
        if (event.origin !== location.origin || event.source !== window.parent) return;
        const payload = event.data && event.data.bukadoShelf;
        if (!payload || !Array.isArray(payload.months) || !payload.months.length) return;
        window.removeEventListener("message", onMessage);
        resolve(payload);
      }
      window.addEventListener("message", onMessage);
      window.parent.postMessage({ bukadoShelfReady: true }, location.origin);
    });
    window.addEventListener("message", (event) => {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      if (event.data && event.data.bukadoShelfClose && mode === "detail") closeDetail();
    });
    async function bukadoStart() {
      const payload = await bukadoData;
      BOOKS = buildMonthBooks(payload);
      document.getElementById("bukado-header").textContent = payload.header || "Moment kita";
      document.getElementById("bukado-subheader").textContent = payload.subheader || "Setahun kita, bulan demi bulan";
      document.getElementById("bukado-year").textContent = payload.year || "2026";
      renderFallbackGrid();
      await loadMonthPhotos(BOOKS);
      await initialize();
    }

    bukadoStart().catch((error) => {
      console.error("Rak buku gagal disiapkan.", error);`,
);

writeFileSync(OUT, html);
console.log(`wrote ${OUT} (${html.length} chars)`);
