"use client";

import { useEffect } from "react";
import { api } from "@/lib/client";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => undefined);
    const reloadKey = "mv-sw-reloaded-v5";
    const onController = () => {
      if (sessionStorage.getItem(reloadKey) === "1") return;
      sessionStorage.setItem(reloadKey, "1");
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onController);
    if (!("PushManager" in window) || Notification.permission !== "granted") {
      return () => navigator.serviceWorker.removeEventListener("controllerchange", onController);
    }
    (async () => {
      try {
        const permission = Notification.permission;
        if (permission !== "granted") return;
        const { publicKey } = await api<{ publicKey: string }>("/api/push");
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
        await api("/api/push", { method: "POST", body: JSON.stringify(sub.toJSON()) });
      } catch {
        /* مرورگر یا مجوز اعلان در دسترس نیست */
      }
    })();
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onController);
  }, []);
  return null;
}
