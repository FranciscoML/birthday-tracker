"use client";
import { useEffect, useState } from "react";

type Status = "idle" | "subscribed" | "unsupported" | "loading" | "error";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) output[i] = rawData.charCodeAt(i);
  return output.buffer;
}

export default function PushButton() {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setStatus(sub ? "subscribed" : "idle"))
      .catch(() => setStatus("idle"));
  }, []);

  const subscribe = async () => {
    setStatus("loading");
    try {
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        alert("Las notificaciones no están configuradas en este entorno.");
        setStatus("idle");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("Debes permitir las notificaciones en el navegador.");
        setStatus("idle");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });

      if (!res.ok) throw new Error("No se pudo registrar la suscripción");
      setStatus("subscribed");
    } catch {
      setStatus("error");
      alert("No se pudo activar las notificaciones. Verifica los permisos del navegador.");
      setTimeout(() => setStatus("idle"), 2000);
    }
  };

  const unsubscribe = async () => {
    setStatus("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setStatus("idle");
    } catch {
      setStatus("subscribed");
      alert("No se pudo desactivar las notificaciones.");
    }
  };

  if (status === "unsupported") return null;

  if (status === "subscribed") {
    return (
      <button className="push-on" onClick={unsubscribe} title="Desactivar notificaciones">
        <span>🔔</span> Notificaciones activas
        <style jsx>{`
          .push-on {
            font-size: 12px; color: var(--gold); display: flex; align-items: center; gap: 6px;
            background: none; border: none; padding: 0;
          }
        `}</style>
      </button>
    );
  }

  return (
    <>
      <button className="push-btn" onClick={subscribe} disabled={status === "loading"}>
        {status === "loading" ? "Activando…" : "🔔 Activar notificaciones"}
      </button>
      <style jsx>{`
        .push-btn {
          font-size: 12px; font-weight: 500;
          background: var(--gold-dim); border: 1px solid var(--gold)44;
          color: var(--gold); border-radius: 99px;
          padding: 6px 14px;
          transition: background var(--transition);
        }
        .push-btn:hover { background: var(--gold-dim); filter: brightness(1.2); }
        .push-btn:disabled { opacity: .6; cursor: not-allowed; }
      `}</style>
    </>
  );
}
