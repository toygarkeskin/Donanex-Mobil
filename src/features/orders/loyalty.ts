/** Puan kuralı sunucudan gelir (`/me/loyalty`); buradaki hesap önizlemedir, sipariş anında sunucu yine denetler. */
export interface LoyaltyRule {
  balance: number;
  pointValueCents: number;
  maxRedeemPercent: number;
}

/** Bu tutarda (kupon düşülmüş, kuruş) en çok kaç puan kullanılabilir. */
export function maxRedeemablePoints(rule: LoyaltyRule | null, amountCents: number): number {
  if (!rule || !(rule.pointValueCents > 0)) return 0;
  const limit = Math.floor((amountCents * rule.maxRedeemPercent) / 100 / rule.pointValueCents);
  return Math.max(0, Math.min(limit, rule.balance));
}
