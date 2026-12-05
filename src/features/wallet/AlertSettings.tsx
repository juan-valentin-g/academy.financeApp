import type { BudgetAlerts } from "./useBudgetAlerts";

export function AlertSettings({ alerts }: { alerts: BudgetAlerts }) {
  const { permission, busy, error } = alerts;
  const status = {
    default: "Recibe un aviso al alcanzar el 80 % y otro al exceder tu límite mensual.",
    granted: "Alertas activadas al 80 % y al exceder el presupuesto mensual.",
    denied: "Notificaciones bloqueadas. Puedes permitirlas en los ajustes de este sitio.",
    unavailable: "Las alertas del sistema requieren un navegador compatible y una conexión inicial segura.",
  };
  return <section className="card alert-settings" aria-labelledby="alerts-heading">
    <h2 id="alerts-heading">Alertas de presupuesto</h2>
    <p role="status">{permission && status[permission]}</p>
    {permission === "default" && <button className="secondary-button" disabled={busy} onClick={alerts.enable}>Activar alertas</button>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {error && permission === "granted" && <button className="secondary-button" onClick={alerts.retry}>Reintentar aviso</button>}
  </section>;
}
