const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
export const money = (cents: number) => currency.format(cents / 100);

export function monthLabel(date: Date) {
  const label = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric" }).format(date);
  return label[0].toUpperCase() + label.slice(1);
}

export function dayLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" }).format(new Date(year, month - 1, day));
}
