"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, type User } from "./api";

export function useProtected(role: "citizen" | "admin") {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch("/auth/me")
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          router.replace("/login");
          return;
        }
        const result = (await response.json()) as User;
        if (result.role !== role) {
          router.replace(result.role === "admin" ? "/admin" : "/citizen");
          return;
        }
        setUser(result);
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [role, router]);

  return { user, loading };
}

export async function signOut() {
  await apiFetch("/auth/logout", { method: "POST" });
  window.location.assign("/login");
}
