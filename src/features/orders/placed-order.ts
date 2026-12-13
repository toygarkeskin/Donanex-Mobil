/*
 * Sipariş yanıtındaki takip kodu YALNIZCA bir kez, sipariş verilirken
 * geliyor (sunucuda yalnızca özeti var). Ödeme ekranına adres parametresiyle
 * taşınmıyor — adres geçmişte ve günlüklerde kalırdı; bellekte tutuluyor.
 */
export interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  trackingCode: string | null;
}

const bellek = new Map<string, PlacedOrder>();

export const rememberPlacedOrder = (s: PlacedOrder) => bellek.set(s.orderId, s);
export const getPlacedOrder = (orderId: string) => bellek.get(orderId) ?? null;
