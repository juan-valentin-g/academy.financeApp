"use client";

import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { PixelIcon } from "../../components/PixelIcon";
import { localDate, type MovementType, type Wallet } from "./domain";
import { monthLabel } from "./format";
import { isWalletStorageKey, LocalStorageWalletRepository, type WalletChange, type WalletRepository } from "./repository";
import { BalanceCard, BudgetCard, MovementList } from "./Overview";
import { WalletDialog, type DialogState } from "./WalletDialog";
import { AlertSettings } from "./AlertSettings";
import { useBudgetAlerts } from "./useBudgetAlerts";
import { InstallControls } from "../pwa/InstallControls";

const screens = [
  { key: "panel", title: "Panel", icon: "panel" },
  { key: "history", title: "Historial", icon: "history" },
  { key: "budget", title: "Presupuesto", icon: "wallet" },
] as const;
type Screen = (typeof screens)[number]["key"];

export function WalletConsole() {
  const repository = useRef<WalletRepository | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loadError, setLoadError] = useState("");
  const [today, setToday] = useState<Date | null>(null);
  const [screen, setScreen] = useState<Screen>("panel");
  const [filter, setFilter] = useState<MovementType | "all">("all");
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "positive" | "expense" | "removed"; id: number } | null>(null);
  const noticeId = useRef(0);
  const [online, setOnline] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadWallet = useCallback(() => {
    try {
      repository.current ??= new LocalStorageWalletRepository(window.localStorage);
      setWallet(repository.current.read());
      setLoadError("");
    } catch (err) {
      setLoadError(err instanceof Error && !(err instanceof DOMException) ? err.message : "No se pudo acceder al almacenamiento de este navegador.");
      setWallet(null);
    }
  }, []);
  useEffect(() => {
    loadWallet();
    let midnight: ReturnType<typeof setTimeout>;
    function syncDate() {
      const now = new Date();
      setToday(now);
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      clearTimeout(midnight);
      midnight = setTimeout(syncDate, tomorrow.getTime() - now.getTime());
    }
    const syncConnection = () => setOnline(navigator.onLine);
    const syncStorage = (event: StorageEvent) => {
      if (isWalletStorageKey(event.key)) loadWallet();
    };
    syncDate();
    syncConnection();
    window.addEventListener("online", syncConnection);
    window.addEventListener("offline", syncConnection);
    window.addEventListener("focus", syncDate);
    window.addEventListener("storage", syncStorage);
    return () => {
      window.removeEventListener("online", syncConnection);
      window.removeEventListener("offline", syncConnection);
      window.removeEventListener("focus", syncDate);
      window.removeEventListener("storage", syncStorage);
      clearTimeout(midnight);
      clearTimeout(timer.current);
    };
  }, [loadWallet]);
  function navigate(to: Screen) {
    swipeStart.current = null;
    setScreen(to);
    setFilter("all");
    window.scrollTo(0, 0);
  }
  function openMovement(type: MovementType) {
    setDialog({ kind: "movement", type });
  }
  function startSwipe(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0];
    swipeStart.current = !dialog && event.touches.length === 1
      ? { x: touch.clientX, y: touch.clientY }
      : null;
  }
  function finishSwipe(event: TouchEvent<HTMLElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || dialog || event.touches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    event.preventDefault();
    const index = screens.findIndex(item => item.key === screen);
    navigate(screens[(index + (dx < 0 ? 1 : -1) + screens.length) % screens.length].key);
  }
  async function save(change: WalletChange, message: string) {
    const updated = await repository.current!.update(change);
    setWallet(updated);
    setDialog(null);
    const tone = change.kind === "remove" ? "removed" : change.kind === "record" && change.movement.type === "expense" ? "expense" : "positive";
    setNotice({ text: message, tone, id: ++noticeId.current });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3000);
  }
  const day = today ? localDate(today) : "";
  const month = day.slice(0, 7);
  const summary = wallet?.summary(month);
  const alerts = useBudgetAlerts(month, summary?.expenses ?? 0, wallet?.monthlyLimit ?? 0);
  return <>
    <a className="skip" href="#main">Ir al contenido</a>
    <header className="topbar"><div className="wrap bar-inner">
      <button className="brand" onClick={() => navigate("panel")} aria-label="Pixel Cartera, inicio"><PixelIcon name="gamepad" size={44} /><span>Pixel<span>Cartera</span></span></button>
      <nav className="wallet-nav" aria-label="Navegación principal"><div className="dock">
        {screens.map(item => <button key={item.key} className="dock-tab" aria-label={item.title} title={item.title} aria-current={screen === item.key ? "page" : undefined} onClick={() => navigate(item.key)}>
          <PixelIcon name={item.icon} size={24} mono /><span className="dock-label">{item.title}</span>
        </button>)}
        <div className="dock-actions">
          <button className="dock-action income" aria-label="Registrar ingreso" title="Registrar ingreso" disabled={!wallet || !day} onClick={() => openMovement("income")}>
            <PixelIcon name="plus" size={22} mono /><span className="dock-label">Ingreso</span>
          </button>
          <button className="dock-action expense" aria-label="Registrar gasto" title="Registrar gasto" disabled={!wallet || !day} onClick={() => openMovement("expense")}>
            <PixelIcon name="minus" size={22} mono /><span className="dock-label">Gasto</span>
          </button>
        </div>
      </div></nav>
      <span className={"connection " + (online ? "connected" : "")}><i />{online === null ? "…" : online ? "En línea" : "Sin conexión"}</span>
    </div></header>
    <main className="wrap wallet-main" id="main" onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchCancel={() => { swipeStart.current = null; }}>
      <div className="page-heading"><h1>{screen === "panel" ? "Mi cartera" : screen === "history" ? "Historial" : "Presupuesto"}</h1>
        {today && <span className="month"><PixelIcon name="calendar" size={19} mono />{monthLabel(today)}</span>}</div>
      {wallet && summary ? <>
        {screen === "panel" && <>
          <div className="overview"><BalanceCard summary={summary} /><BudgetCard summary={summary} limit={wallet.monthlyLimit} onAdjust={() => setDialog({ kind: "budget", limit: wallet.monthlyLimit })} /></div>
          <div className="panel-actions">
            <button className="game-button mint" onClick={() => openMovement("income")}><PixelIcon name="plus" size={20} mono />Registrar ingreso</button>
            <button className="game-button coral" onClick={() => openMovement("expense")}><PixelIcon name="minus" size={20} mono />Registrar gasto</button>
          </div>
        </>}
        {screen !== "budget" ? <section className="ledger" aria-labelledby="ledger-heading">
          <div className="section-head"><h2 id="ledger-heading"><PixelIcon name="history" mono size={23} />{screen === "panel" ? "Últimos movimientos" : "Movimientos"}</h2>
            {screen === "panel" && <button className="secondary-button" onClick={() => navigate("history")}>Ver historial</button>}</div>
          {screen === "history" && <div className="filters">{(["all", "income", "expense"] as const).map((f, i) => <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{["Todos", "Ingresos", "Gastos"][i]}</button>)}</div>}
          <MovementList movements={screen === "panel" ? wallet.movements.slice(0, 4) : wallet.movements.filter(row => filter === "all" || filter === row.type)} onSelect={movement => setDialog({ kind: "movement", type: movement.type, movement })} />
        </section> : <div className="budget-view"><BudgetCard summary={summary} limit={wallet.monthlyLimit} onAdjust={() => setDialog({ kind: "budget", limit: wallet.monthlyLimit })} /><AlertSettings alerts={alerts} /></div>}
      </> : loadError ? <div><p className="form-error" role="alert">{loadError}</p><button className="secondary-button" onClick={loadWallet}>Volver a intentar</button></div> : <p role="status">Cargando cartera…</p>}
      <footer><InstallControls />{wallet && <p>Tu cartera se guarda en este navegador.</p>}</footer>
    </main>
    <div className="notice-region" role="status" aria-atomic="true">{notice && <div key={notice.id} className={"notice notice-" + notice.tone}>{notice.text}</div>}</div>
    {dialog && wallet && <WalletDialog state={dialog} today={day} onClose={() => setDialog(null)} onSave={save} />}
  </>;
}
