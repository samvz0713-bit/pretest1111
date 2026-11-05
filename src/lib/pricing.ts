export const AVULSO_PRICE = 45;
export const MAX_AVULSO = 10;
export const MAX_COMBO = 40;

/** Preço por pessoa no combo: cai conforme o grupo cresce. */
export const TIERS = [
  { min: 1, price: 45, label: "1 a 2 pessoas" },
  { min: 3, price: 40, label: "3 a 5 pessoas" },
  { min: 6, price: 35, label: "6 a 9 pessoas" },
  { min: 10, price: 30, label: "10 pessoas ou mais" },
];
export const tierFor = (n: number) => TIERS.filter((t) => n >= t.min).at(-1) ?? TIERS[0]!;
export const nextTier = (n: number) => TIERS.find((t) => t.min > n);

export function orderTotal(avulso: number, people: number) {
  const unit = people > 0 ? tierFor(people).price : 0;
  return avulso * AVULSO_PRICE + people * unit;
}
