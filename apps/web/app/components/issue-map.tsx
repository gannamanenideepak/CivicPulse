"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = { lat: number; lon: number };
type Bin = { id: string; lat: number; lon: number; status: string; is_demo: boolean; distance_m: number };

export function IssueMap({ point, bins, onMove, binLabel, mapLabel, showTiles }: {
  point: Point;
  bins: Bin[];
  onMove: (point: Point) => void;
  binLabel: string;
  mapLabel: string;
  showTiles: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const issueMarker = useRef<Leaflet.Marker | null>(null);
  const binMarkers = useRef<Leaflet.Marker[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let disposed = false;
    import("leaflet").then((L) => {
      if (disposed || !container.current) return;
      const instance = L.map(container.current, { scrollWheelZoom: false })
        .setView([point.lat, point.lon], 15);
      map.current = instance;

      if (showTiles) {
        // This request is made only for fixed demo coordinates or after the
        // resident chooses to load a street map for their live location.
        L.tileLayer(
          process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          },
        ).addTo(instance);
      }

      const issueIcon = L.divIcon({ className: "", html: '<span class="issue-pin">●</span>', iconSize: [40, 40], iconAnchor: [20, 20] });
      const marker = L.marker([point.lat, point.lon], { draggable: true, autoPan: true, icon: issueIcon })
        .addTo(instance);
      marker.on("dragend", () => {
        const moved = marker.getLatLng();
        onMove({ lat: moved.lat, lon: moved.lng });
      });
      issueMarker.current = marker;
      setReady(true);
      requestAnimationFrame(() => instance.invalidateSize());
    });
    return () => {
      disposed = true;
      binMarkers.current = [];
      issueMarker.current = null;
      map.current?.remove();
      map.current = null;
    };
  // Parent remounts the map when switching live/demo position or tile consent.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    issueMarker.current?.setLatLng([point.lat, point.lon]);
  }, [point]);

  useEffect(() => {
    if (!map.current || !ready) return;
    binMarkers.current.forEach((marker) => marker.remove());
    binMarkers.current = [];
    import("leaflet").then((L) => {
      if (!map.current) return;
      const binIcon = L.divIcon({ className: "", html: '<span class="bin-marker">▣</span>', iconSize: [31, 31], iconAnchor: [15, 15] });
      binMarkers.current = bins.map((bin) => {
        const popup = document.createElement("div");
        popup.textContent = `${binLabel} · ${bin.status} · ${bin.distance_m} m`;
        return L.marker([bin.lat, bin.lon], { icon: binIcon, title: binLabel })
          .bindPopup(popup).addTo(map.current!);
      });
    });
  }, [bins, binLabel, ready]);

  return <div ref={container} className="issue-map" role="region" aria-label={mapLabel} />;
}
