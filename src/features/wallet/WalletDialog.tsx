import { useEffect, useRef, useState, type FormEvent } from "react";
import { categories, parseAmount, type Movement, type MovementType } from "./domain";
import type { WalletChange } from "./repository";
import { PixelIcon } from "../../components/PixelIcon";

export type DialogState = { kind: "budget"; limit: number } | { kind: "movement"; type: MovementType; movement?: Movement };

type Props = {
  state: DialogState;
  today: string;
  onClose: () => void;
  onSave: (change: WalletChange, message: string) => Promise<void>;
};

export function WalletDialog({ state, today, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const budget = state.kind === "budget";
  const original = state.kind === "movement" ? state.movement : undefined;
  const [type, setType] = useState<MovementType>(state.kind === "movement" ? state.type : "expense");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const noun = type === "income" ? "ingreso" : "gasto";
  const title = budget ? "Ajustar presupuesto" : confirmDelete ? "¿Eliminar movimiento?" : (original ? "Editar " : "Registrar ") + noun;
  async function save(change: WalletChange, message: string) {
    setSaving(true);
    setError("");
    try { await onSave(change, message); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar el cambio."); }
    finally { setSaving(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    try {
      const cents = parseAmount(String(values.get("amount")));
      if (budget) {
        void save({ kind: "budget", cents, previous: state.limit }, "Presupuesto actualizado");
      } else {
        const movement = {
          id: original?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join(""),
          type, cents, concept: String(values.get("concept")), date: String(values.get("date")), category: String(values.get("category")),
        };
        void save({ kind: "record", movement, previous: original }, original ? "Movimiento actualizado" : type === "income" ? "Ingreso registrado" : "Gasto registrado");
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Revisa los datos."); }
  }
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={event => saving ? event.preventDefault() : onClose()}>
    <div className="dialog-head"><h2 id="dialog-title"><PixelIcon name={budget ? "chest" : "coin"} size={28} />{title}</h2>
      <button type="button" className="close-button" aria-label="Cerrar" disabled={saving} onClick={onClose}>×</button></div>
    {confirmDelete && original ? <div className="dialog-form">
      <p>Se eliminará «{original.concept}» y se recalculará tu saldo.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="game-button coral" disabled={saving} onClick={() => save({ kind: "remove", previous: original }, "Movimiento eliminado")}>Eliminar movimiento</button>
      <button className="secondary-button" disabled={saving} onClick={() => setConfirmDelete(false)}>Volver</button>
    </div> : <form className="dialog-form" onSubmit={submit}>
      <label>{budget ? "Límite mensual (MXN)" : "Monto (MXN)"}<input name="amount" type="text" inputMode="decimal" required maxLength={13} placeholder="0.00" defaultValue={budget ? (state.limit / 100).toFixed(2) : original ? (original.cents / 100).toFixed(2) : ""} /></label>
      {!budget && <>
        <label>Concepto<input name="concept" required maxLength={70} defaultValue={original?.concept} placeholder={type === "income" ? "Ej. Pago de quincena" : "Ej. Pasaje de autobús"} /></label>
        {original && <label>Tipo<select value={type} onChange={event => setType(event.target.value as MovementType)}><option value="income">Ingreso</option><option value="expense">Gasto</option></select></label>}
        <div className="form-pair"><label>Categoría<select key={type} name="category" defaultValue={original?.type === type ? original.category : categories[type][0]}>{categories[type].map(option => <option key={option}>{option}</option>)}</select></label>
          <label>Fecha<input name="date" type="date" required defaultValue={original?.date ?? today} max={today} /></label></div>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button disabled={saving} className={"game-button " + (budget ? "lilac" : type === "income" ? "mint" : "coral")}>{budget ? "Guardar límite" : original ? "Guardar cambios" : "Guardar " + noun}</button>
      {original && <button type="button" disabled={saving} className="text-button danger" onClick={() => { setError(""); setConfirmDelete(true); }}>Eliminar movimiento</button>}
    </form>}
  </dialog>;
}
