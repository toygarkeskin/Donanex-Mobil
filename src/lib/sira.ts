/**
 * İşleri çağrılma sırasıyla, birbirini beklettirerek çalıştırır. Bir iş hata
 * verirse sıradakiler yine çalışır; hata yalnızca o işin çağıranına döner.
 */
export function siraliCalistirici() {
  let kuyruk: Promise<unknown> = Promise.resolve();
  return function calistir<T>(is: () => Promise<T>): Promise<T> {
    const sonuc = kuyruk.then(is, is);
    kuyruk = sonuc.catch(() => {});
    return sonuc;
  };
}
