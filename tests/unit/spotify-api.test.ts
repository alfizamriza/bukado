import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ID = "4cOdK2wGLETKBW3PvgPWqT";

function mockFetch(searchStatus = 200) {
  const calls: string[] = [];
  const fn = vi.fn(async (url: string | URL) => {
    const u = String(url);
    calls.push(u);
    if (u.startsWith("https://accounts.spotify.com/api/token")) {
      return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), { status: 200 });
    }
    if (searchStatus !== 200) return new Response("{}", { status: searchStatus });
    return new Response(
      JSON.stringify({
        tracks: {
          items: [
            {
              id: ID,
              name: "Lagu Uji",
              duration_ms: 213000,
              artists: [{ name: "Penyanyi A" }, { name: "Penyanyi B" }],
              album: { name: "Album", images: [{ url: "https://i.scdn.co/big", width: 640 }, { url: "https://i.scdn.co/small", width: 64 }] },
            },
            { id: "bukan-id-valid", name: "Dibuang" },
            { id: ID.replace("4", "5"), name: "Tanpa sampul", album: { images: [{ url: "http://tidak-aman", width: 300 }] } },
          ],
        },
      }),
      { status: 200 },
    );
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}

describe("Spotify Web API search", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("SPOTIFY_CLIENT_ID", "cid");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("dinonaktifkan bila kunci kosong", async () => {
    vi.stubEnv("SPOTIFY_CLIENT_ID", "");
    const { isSpotifySearchConfigured } = await import("@/lib/spotify-api");
    expect(isSpotifySearchConfigured()).toBe(false);
  });

  it("memetakan hasil, membuang ID tidak valid & sampul non-https", async () => {
    const calls = mockFetch();
    const { searchTracks } = await import("@/lib/spotify-api");
    const tracks = await searchTracks("  lagu uji ");
    expect(tracks).toEqual([
      { id: ID, name: "Lagu Uji", artists: "Penyanyi A, Penyanyi B", album: "Album", cover: "https://i.scdn.co/small", durationMs: 213000 },
      { id: ID.replace("4", "5"), name: "Tanpa sampul", artists: "", album: "", cover: null, durationMs: 0 },
    ]);
    const search = new URL(calls.find((u) => u.startsWith("https://api.spotify.com/"))!);
    expect(search.searchParams.get("q")).toBe("lagu uji");
    expect(search.searchParams.get("type")).toBe("track");
    expect(search.searchParams.get("market")).toBe("ID");
  });

  it("token di-cache antar pencarian", async () => {
    const calls = mockFetch();
    const { searchTracks } = await import("@/lib/spotify-api");
    await searchTracks("a b");
    await searchTracks("c d");
    expect(calls.filter((u) => u.includes("accounts.spotify.com")).length).toBe(1);
  });

  it("kueri kosong tidak memanggil Spotify; error API dilempar", async () => {
    const calls = mockFetch(500);
    const { searchTracks } = await import("@/lib/spotify-api");
    expect(await searchTracks("   ")).toEqual([]);
    expect(calls.length).toBe(0);
    await expect(searchTracks("x y")).rejects.toThrow();
  });

  it("403 menyembunyikan pencarian sementara", async () => {
    mockFetch(403);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { searchTracks, isSpotifySearchConfigured } = await import("@/lib/spotify-api");
    expect(isSpotifySearchConfigured()).toBe(true);
    await expect(searchTracks("x y")).rejects.toThrow();
    expect(isSpotifySearchConfigured()).toBe(false);
  });
});
