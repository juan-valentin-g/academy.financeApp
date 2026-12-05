"use client";

import { useEffect, useState } from "react";
import { offlineBuild, walletWorker } from "./worker";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallControls() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [offline, setOffline] = useState<"loading" | "ready" | "error" | "unsupported">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const sync = () => setInstalled(standalone.matches);
    function onPrompt(event: Event) {
      event.preventDefault();
      setPrompt(event as InstallEvent);
      setHelp(false);
    }
    function onInstalled() {
      setInstalled(true);
      setPrompt(null);
      setHelp(false);
    }
    sync();
    standalone.addEventListener("change", sync);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      standalone.removeEventListener("change", sync);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!offlineBuild || !window.isSecureContext || !("serviceWorker" in navigator)) {
      setOffline("unsupported");
      return;
    }
    let current = true;
    function prepare() {
      setOffline("loading");
      walletWorker().then(
        () => { if (current) setOffline("ready"); },
        () => { if (current) setOffline("error"); },
      );
    }
    prepare();
    window.addEventListener("online", prepare);
    return () => { current = false; window.removeEventListener("online", prepare); };
  }, [attempt]);

  async function install() {
    if (!prompt) { setHelp(!help); return; }
    setPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") setInstalled(true);
    } catch { setHelp(true); }
  }
  const status = {
    loading: "Preparando la cartera para usarla sin conexión…",
    ready: "Lista para usar sin conexión.",
    error: "Descarga incompleta. Vuelve a conectarte para terminar.",
    unsupported: offlineBuild ? "Para usarla sin conexión, abre la cartera en un navegador compatible mediante HTTPS o localhost." : "El modo sin conexión está disponible en la versión de producción.",
  };
  return <div className="install-controls">
    <div className="install-row">
      <span role="status">{status[offline]}</span>
      {offline === "error" && <button className="text-button" onClick={() => setAttempt(value => value + 1)}>Reintentar descarga</button>}
      {!installed && offline === "ready" && <button className="secondary-button" onClick={install}>Instalar app</button>}
    </div>
    {help && !installed && <p>En Chrome para Android, abre el menú ⋮ y toca «Instalar aplicación» o «Agregar a la pantalla principal».</p>}
  </div>;
}
