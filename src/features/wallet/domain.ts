export type MovementType = "income" | "expense";
export type Movement = Readonly<{
  id: string;
  type: MovementType;
  concept: string;
  cents: number;
  category: string;
  date: string;
}>;

export const categories = {
  expense: ["Alimentos", "Transporte", "Despensa", "Estudios", "Otros"],
  income: ["Sueldo", "Beca", "Otros"],
} as const;

export function isMovement(value: unknown): value is Movement {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Record<keyof Movement, unknown>>;
  if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return false;
  const date = new Date(row.date + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === row.date
    && typeof row.id === "string" && row.id.length > 0
    && typeof row.concept === "string" && row.concept.trim().length > 0
    && typeof row.cents === "number" && Number.isSafeInteger(row.cents) && row.cents > 0
    && (row.type === "income" || row.type === "expense")
    && categories[row.type].some(category => category === row.category);
}

export function localDate(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function parseAmount(value: string): number {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized)) throw new Error("Escribe un monto válido con hasta dos decimales.");
  const [pesos, decimals = ""] = normalized.split(".");
  const cents = Number(pesos) * 100 + Number(decimals.padEnd(2, "0"));
  if (cents <= 0) throw new Error("El monto debe ser mayor que cero.");
  return cents;
}

export class Wallet {
  constructor(
    readonly movements: readonly Movement[],
    readonly monthlyLimit: number,
  ) {}

  summary(month: string) {
    let balance = 0;
    let income = 0;
    let expenses = 0;
    for (const movement of this.movements) {
      balance += movement.type === "income" ? movement.cents : -movement.cents;
      if (movement.date.startsWith(month)) {
        if (movement.type === "income") income += movement.cents;
        else expenses += movement.cents;
      }
    }
    return { balance, income, expenses, remaining: this.monthlyLimit - expenses, percent: expenses * 100 / this.monthlyLimit };
  }

  record(movement: Movement) {
    if (!movement.concept.trim()) throw new Error("Escribe el concepto del movimiento.");
    if (!isMovement(movement)) throw new Error("Revisa la fecha, el monto y la categoría.");
    const others = this.movements.filter(row => row.id !== movement.id);
    const sorted = [{ ...movement, concept: movement.concept.trim() }, ...others].sort((a, b) => b.date.localeCompare(a.date));
    return new Wallet(sorted, this.monthlyLimit);
  }

  remove(id: string) {
    return new Wallet(this.movements.filter(row => row.id !== id), this.monthlyLimit);
  }

  withLimit(cents: number) {
    if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("El límite debe ser mayor que cero.");
    return new Wallet(this.movements, cents);
  }
}
