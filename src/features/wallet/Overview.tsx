import { PixelIcon, categoryIcons } from "../../components/PixelIcon";
import type { Movement, Wallet } from "./domain";
import { dayLabel, money } from "./format";

type Summary = ReturnType<Wallet["summary"]>;

export function BalanceCard({ summary }: { summary: Summary }) {
  return <section className="card balance-card" aria-labelledby="balance-title">
    <div className="balance-landscape">
      <h2 id="balance-title"><PixelIcon name="coin" size={24} />Saldo disponible</h2>
      <div className="balance-amount">{money(summary.balance)} <small>MXN</small></div>
    </div>
    <div className="balance-stats">
      <div><span><PixelIcon name="up" size={17} mono />Ingresos del mes</span><strong>{money(summary.income)}</strong></div>
      <div><span><PixelIcon name="down" size={17} mono />Gastos del mes</span><strong>{money(summary.expenses)}</strong></div>
    </div>
  </section>;
}

export function BudgetCard({ summary, limit, onAdjust }: { summary: Summary; limit: number; onAdjust: () => void }) {
  const { percent, remaining } = summary;
  const level = percent >= 100 ? "over" : percent >= 80 ? "warning" : "";
  const percentLabel = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 }).format(Math.floor(percent * 10) / 10);
  return <section className={"card budget-card " + level} aria-labelledby="budget-title">
    <h2 id="budget-title"><PixelIcon name="chest" size={30} />Presupuesto mensual</h2>
    <div className="budget-numbers"><strong>{money(summary.expenses)}</strong> <span>de {money(limit)}</span></div>
    <div className="progress" role="meter" aria-label="Presupuesto consumido" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, percent)} aria-valuetext={percentLabel + " % consumido"}>
      <i style={{ width: Math.min(100, percent) + "%" }} />
    </div>
    <div className="progress-caption"><span>Consumido</span><b>{percentLabel}%</b></div>
    <p className="remaining">{remaining < 0 ? "Excedido por " : "Te quedan "}<strong>{money(Math.abs(remaining))}</strong></p>
    <button className="text-button" onClick={onAdjust}>Ajustar presupuesto</button>
  </section>;
}

export function MovementList({ movements, onSelect }: { movements: readonly Movement[]; onSelect: (row: Movement) => void }) {
  if (!movements.length) return <p className="empty">Sin movimientos para mostrar.</p>;
  return <ul className="movement-list">{movements.map(row => <li key={row.id}>
    <button className="movement" onClick={() => onSelect(row)} aria-label={"Editar " + row.concept}>
      <span className={"item-icon icon-" + (categoryIcons[row.category] || "other")}><PixelIcon name={categoryIcons[row.category] || "other"} size={32} /></span>
      <span className="item-name"><strong>{row.concept}</strong><small>{row.category}</small></span>
      <span className="item-date">{dayLabel(row.date)}</span>
      <span className={"item-amount " + row.type}>{row.type === "income" ? "+" : "−"}{money(row.cents)}</span>
    </button>
  </li>)}</ul>;
}
