"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Point = { lat: number; lon: number };
type Bin = { id: string; lat: number; lon: number; status: string; is_demo: boolean; distance_m: number };

export function IssueMap({ point, bins, onMove, binLabel, fallbackLabel }: {
  point: Point;
  bins: Bin[];
  onMove: (point: Point) => void;
  binLabel: string;
  fallbackLabel: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const fallbackArea = useRef<HTMLDivElement>(null);
  const center = useRef(point);
  const dragging = useRef(false);
  const map = useRef<MapLibreMap | null>(null);
  const issueMarker = useRef<Marker | null>(null);
  const binMarkers = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [pin, setPin] = useState({ x: 0.5, y: 0.5 });

  function positionFromPointer(event: React.PointerEvent<HTMLButtonElement>) {
    const rect = fallbackArea.current?.getBoundingClientRect();
    if (!rect) return pin;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setPin({ x, y });
    return { x, y };
  }

  function commitFallback(next: { x: number; y: number }) {
    onMove({
      lat: center.current.lat + (0.5 - next.y) * 0.04,
      lon: center.current.lon + (next.x - 0.5) * 0.04,
    });
  }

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
      let instance: MapLibreMap;
      try {
        instance = new Map({ container: container.current, style, center: [point.lon, point.lat], zoom: 15 });
      } catch {
        // Some browsers disable WebGL. Keep a working coordinate pin.
        setFallback(true);
        return;
      }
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
    }).catch(() => { if (!disposed) setFallback(true); });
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

  return fallback ? (
    <div ref={fallbackArea} className="issue-map fallback-map" role="region" aria-label={fallbackLabel}>
      <p className="fallback-label">{fallbackLabel}</p>
      {bins.map((bin) => {
        const x = 0.5 + (bin.lon - center.current.lon) / 0.04;
        const y = 0.5 - (bin.lat - center.current.lat) / 0.04;
        if (x < 0 || x > 1 || y < 0 || y > 1) return null;
        return <span key={bin.id} className="bin-marker fallback-bin" title={`${binLabel} · ${bin.distance_m} m`}
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>▣</span>;
      })}
      <button type="button" className="fallback-pin" style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
        aria-label={fallbackLabel}
        onPointerDown={(event) => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={(event) => { if (dragging.current) positionFromPointer(event); }}
        onPointerUp={(event) => { if (dragging.current) { dragging.current = false; commitFallback(positionFromPointer(event)); } }}
        onPointerCancel={() => { dragging.current = false; }}
        onKeyDown={(event) => {
          const step = 0.02;
          const next = { ...pin };
          if (event.key === "ArrowLeft") next.x = Math.max(0, pin.x - step);
          else if (event.key === "ArrowRight") next.x = Math.min(1, pin.x + step);
          else if (event.key === "ArrowUp") next.y = Math.max(0, pin.y - step);
          else if (event.key === "ArrowDown") next.y = Math.min(1, pin.y + step);
          else return;
          event.preventDefault();
          setPin(next);
          commitFallback(next);
        }}
      >●</button>
    </div>
  ) : <div ref={container} className="issue-map" role="region" aria-label={fallbackLabel} />;
}
