"use client";

import { useState } from "react";

export default function HomePage() {
  const [locationStatus, setLocationStatus] = useState("Location access is required to use CivicPulse.");

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("This browser does not support location access.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationStatus(
          `Location detected: ${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`,
        );
      },
      () => setLocationStatus("Location access was denied. Please enable it in browser settings."),
    );
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <p className="eyebrow">CivicPulse</p>
        <h1>Report civic issues with your location and voice.</h1>
        <p className="subtitle">
          Phase 1 supports GHMC Hyderabad and Vijayawada with Telugu and English reporting,
          smart dustbin guidance, and transparent complaint tracking.
        </p>
        <button className="primary-button" onClick={requestLocation}>
          Allow location access
        </button>
        <p className="status-text">{locationStatus}</p>
      </section>
    </main>
  );
}

