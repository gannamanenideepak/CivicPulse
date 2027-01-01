"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Point = { lat: number; lon: number };
type Bin = { id: string; lat: number; lon: number; status: string; is_demo: boolean; distance_m: number };

export function IssueMap({ point, bins, onMove, binLabel }: {
  point: Point;
  bins: Bin[];
  onMove: (point: Point) => void;
  binLabel: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const issueMarker = useRef<Marker | null>(null);
  const binMarkers = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let disposed = false;
    import("maplibre-gl").then(({ Map, Marker, NavigationControl }) => {
      if (disposed || !container.current) return;
      // A public tile host would receive the user's map viewport. Operators
      // can configure their own style URL when their map service is ready.
      const style = process.env.NEXT_PUBLIC_MAP_STYLE_URL || {
        version: 8 as const,
        sources: {},
        layers: [{ id: "background", type: "background" as const, paint: { "background-color": "#e8f2f5" } }],
      };
      const instance = new Map({ container: container.current, style, center: [point.lon, point.lat], zoom: 15 });
      instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
      map.current = instance;
      setReady(true);
      const marker = new Marker({ color: "#dc3b46", draggable: true })
        .setLngLat([point.lon, point.lat]).addTo(instance);
      marker.on("dragend", () => {
        const coords = marker.getLngLat();
        onMove({ lat: coords.lat, lon: coords.lng });
      });
      issueMarker.current = marker;
    });
    return () => {
      disposed = true;
      binMarkers.current.forEach((marker) => marker.remove());
      binMarkers.current = [];
      issueMarker.current?.remove();
      issueMarker.current = null;
      map.current?.remove();
      map.current = null;
    };
  // Map is mounted anew when the user changes between live and demo positions.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map.current) return;
    issueMarker.current?.setLngLat([point.lon, point.lat]);
  }, [point]);

  useEffect(() => {
    if (!map.current) return;
    binMarkers.current.forEach((marker) => marker.remove());
    binMarkers.current = [];
    import("maplibre-gl").then(({ Marker, Popup }) => {
      if (!map.current) return;
      binMarkers.current = bins.map((bin) => {
        const symbol = document.createElement("span");
        symbol.className = "bin-marker";
        symbol.textContent = "▣";
        symbol.setAttribute("aria-label", binLabel);
        const popup = new Popup({ offset: 14 }).setText(`${binLabel} · ${bin.status} · ${bin.distance_m} m`);
        return new Marker({ element: symbol }).setLngLat([bin.lon, bin.lat]).setPopup(popup).addTo(map.current!);
      });
    });
  }, [bins, binLabel, ready]);

  return <div ref={container} className="issue-map" role="region" aria-label="Issue location map" />;
}
