type Address = Record<string, string | undefined>;
type Place = { area: string | null; city: string | null };

const cache = new Map<string, Place>();
let lastRequest = 0;
let queue: Promise<void> = Promise.resolve();

function schedule<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(async () => {
    const pause = Math.max(0, 1100 - (Date.now() - lastRequest));
    if (pause) await new Promise((resolve) => setTimeout(resolve, pause));
    lastRequest = Date.now();
    return task();
  });
  queue = result.then(() => undefined, () => undefined);
  return result;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const lang = url.searchParams.get("lang") === "te" ? "te" : "en";

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !url.searchParams.has("lat") || !url.searchParams.has("lon")) {
    return Response.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  // Round before sending location to the geocoder and cache by approximate area.
  const roundedLat = lat.toFixed(3);
  const roundedLon = lon.toFixed(3);
  const key = `${roundedLat},${roundedLon},${lang}`;
  const cached = cache.get(key);
  if (cached) return Response.json(cached);

  // Configure a self-hosted geocoder. Never send a user's location to a public
  // third-party service without an explicit decision and disclosure.
  const baseUrl = process.env.REVERSE_GEOCODER_URL;
  if (!baseUrl) return Response.json({ error: "Geocoder is not configured" }, { status: 503 });

  try {
    const result = await schedule(async () => {
      const endpoint = new URL("/reverse", baseUrl);
      endpoint.search = new URLSearchParams({
        format: "jsonv2", lat: roundedLat, lon: roundedLon, zoom: "16", addressdetails: "1", "accept-language": lang,
      }).toString();
      const response = await fetch(endpoint, {
        headers: { "User-Agent": "CivicPulse/0.1 (https://github.com/gannamanenideepak/CivicPulse)" },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Geocoder returned ${response.status}`);
      const data = (await response.json()) as { address?: Address };
      const address = data.address || {};
      const city = address.city || address.town || address.municipality || address.county || address.state_district || null;
      const area = address.neighbourhood || address.suburb || address.village || address.hamlet || address.city_district || null;
      const place = { area: area === city ? null : area, city };
      if (!place.area && !place.city) throw new Error("No place name returned");
      return place;
    });
    cache.set(key, result);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Place lookup unavailable" }, { status: 502 });
  }
}
