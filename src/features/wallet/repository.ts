import { isMovement, Wallet, type Movement } from "./domain";

export type WalletChange =
  | { kind: "budget"; previous: number; cents: number }
  | { kind: "record"; previous?: Movement; movement: Movement }
  | { kind: "remove"; previous: Movement };

export interface WalletRepository {
  read(): Wallet;
  update(change: WalletChange): Promise<Wallet>;
}

const prefix = "pixel-cartera:v1:";
const budgetKey = prefix + "monthly-limit";
const movementPrefix = prefix + "movement:";
const initialLimit = 200_000;

export function isWalletStorageKey(key: string | null) {
  return key === null || key.startsWith(prefix);
}

function unpack(value: string): unknown {
  try { return JSON.parse(value); }
  catch { throw invalidData(); }
}

function invalidData() {
  return new Error("No se pudieron leer los datos guardados de la cartera. Se conserva el contenido original.");
}

function conflict() {
  return new Error("Otra pestaña cambió este registro. Cierra el formulario y vuelve a abrirlo para ver la versión actual.");
}

export class LocalStorageWalletRepository implements WalletRepository {
  constructor(private readonly storage: Storage) {}

  read(): Wallet {
    const rawLimit = this.storage.getItem(budgetKey);
    const limit = rawLimit === null ? initialLimit : unpack(rawLimit);
    if (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit <= 0) throw invalidData();

    const entries: { movement: Movement; savedAt: number }[] = [];
    for (let index = 0; index < this.storage.length; index++) {
      const key = this.storage.key(index);
      if (!key?.startsWith(movementPrefix)) continue;
      const raw = this.storage.getItem(key);
      if (raw === null) continue;
      const entry = unpack(raw);
      if (!entry || typeof entry !== "object" || !("movement" in entry) || !isMovement(entry.movement)
        || key !== movementPrefix + entry.movement.id || !("savedAt" in entry) || typeof entry.savedAt !== "number"
        || !Number.isSafeInteger(entry.savedAt)) throw invalidData();
      entries.push({ movement: entry.movement, savedAt: entry.savedAt });
    }
    entries.sort((a, b) => b.movement.date.localeCompare(a.movement.date) || b.savedAt - a.savedAt || a.movement.id.localeCompare(b.movement.id));
    return new Wallet(entries.map(entry => entry.movement), limit);
  }

  async update(change: WalletChange): Promise<Wallet> {
    const commit = () => {
      const current = this.read();
      if (change.kind === "budget") {
        if (current.monthlyLimit !== change.previous) throw conflict();
        const next = current.withLimit(change.cents);
        this.storage.setItem(budgetKey, JSON.stringify(next.monthlyLimit));
        return next;
      }
      const id = change.kind === "record" ? change.movement.id : change.previous.id;
      const stored = current.movements.find(row => row.id === id);
      if (JSON.stringify(stored) !== JSON.stringify(change.previous)) throw conflict();
      const key = movementPrefix + id;
      if (change.kind === "remove") {
        const next = current.remove(id);
        this.storage.removeItem(key);
        return next;
      }
      const next = current.record(change.movement);
      const movement = next.movements.find(row => row.id === id)!;
      this.storage.setItem(key, JSON.stringify({ movement, savedAt: Date.now() }));
      return next;
    };
    try {
      return navigator.locks ? await navigator.locks.request(prefix, commit) : commit();
    } catch (err) {
      if (err instanceof DOMException) throw new Error("No se guardó el cambio. Revisa el espacio disponible y el permiso de almacenamiento del navegador.");
      throw err;
    }
  }
}
