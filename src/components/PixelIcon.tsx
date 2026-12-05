type IconName = "gamepad" | "panel" | "history" | "wallet" | "calendar" | "up" | "down" | "plus" | "minus" | "coin" | "food" | "bus" | "book" | "basket" | "cash" | "other" | "chest";

export function PixelIcon({ name, size = 24, mono = false }: { name: IconName; size?: number; mono?: boolean }) {
  const url = "/art/" + name + ".png";
  if (mono) return <span aria-hidden="true" className="pixel-icon mono" style={{ width: size, height: size, maskImage: "url(" + url + ")" }} />;
  return <img alt="" className="pixel-icon" width={size} height={size} src={url} />;
}

export const categoryIcons: Record<string, IconName> = {
  Alimentos: "food", Transporte: "bus", Estudios: "book", Despensa: "basket", Sueldo: "cash", Beca: "coin",
};
