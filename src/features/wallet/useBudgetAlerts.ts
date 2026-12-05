"use client";

import { useEffect, useState } from "react";
import { walletWorker } from "../pwa/worker";

type PermissionState = NotificationPermission | "unavailable";

function permissionState(): PermissionState {
  if (!window.isSecureContext || !("Notification" in window) || !("serviceWorker" in navigator)
    || typeof Notification.requestPermission !== "function") return "unavailable";
  return Notification.permission;
}

async function sendBudgetAlert(month: string, expenses: number, limit: number) {
  const { active } = await walletWorker();
  if (!active) throw new Error();
  await new Promise<void>((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = window.setTimeout(() => finish(false), 10000);
    function finish(ok: boolean) {
      window.clearTimeout(timeout);
      channel.port1.close();
      if (ok) resolve(); else reject(new Error());
    }
    channel.port1.onmessage = event => finish(event.data === true);
    try {
      active.postMessage({ type: "budget-alert", month, expenses, limit }, [channel.port2]);
    } catch { finish(false); }
  });
}

export function useBudgetAlerts(month: string, expenses: number, limit: number) {
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let status: PermissionStatus | undefined;
    const sync = () => setPermission(permissionState());
    sync();
    window.addEventListener("focus", sync);
    navigator.permissions?.query({ name: "notifications" }).then(result => {
      if (!active) return;
      status = result;
      status.addEventListener("change", sync);
      sync();
    }).catch(() => {});
    return () => {
      active = false;
      window.removeEventListener("focus", sync);
      status?.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (permission !== "granted" || !limit || !month) return;
    let current = true;
    setError("");
    // Prepare the worker while online, including before the first threshold.
    const delivery = expenses >= Math.ceil(limit * 0.8)
      ? sendBudgetAlert(month, expenses, limit)
      : walletWorker();
    delivery.catch(() => {
      if (current) setError("No se pudo preparar o mostrar la alerta del sistema.");
    });
    return () => { current = false; };
  }, [permission, month, expenses, limit, attempt]);

  async function enable() {
    setError("");
    setBusy(true);
    try { setPermission(await Notification.requestPermission()); }
    catch { setError("No se pudo solicitar el permiso de notificaciones."); }
    finally { setBusy(false); }
  }

  return { permission, busy, error, enable, retry: () => setAttempt(value => value + 1) };
}

export type BudgetAlerts = ReturnType<typeof useBudgetAlerts>;
