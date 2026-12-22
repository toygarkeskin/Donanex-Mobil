import { freshProductListRoute } from "@/lib/product-list-route";

it("makes every visit to the product list a new request and leaves other routes alone", () => {
  expect(freshProductListRoute("/urunler")).toMatch(/^\/urunler\?an=\d+$/);
  expect(freshProductListRoute("/urunler?kategori=ssd")).toMatch(/^\/urunler\?kategori=ssd&an=\d+$/);
  expect(freshProductListRoute("/urun/shop/ssd-1")).toBe("/urun/shop/ssd-1");
  expect(freshProductListRoute("/magazalar")).toBe("/magazalar");
});
