# Storefront

**Ships.** Product loading was seen working on an iPhone; variant choice has
automated tests; search, filters, stores and brands have not been checked by
hand since the restructure.

| Screen | What it does |
|---|---|
| Home | Slider, banners, categories, recommendations |
| Products | Search, category filter, sorting, paging; store, brand, price and stock filters come from links |
| Product | Gallery, variants, stock, reviews with photos, questions and answers, similar products, favourites |
| Stores, store, brand | Listings by seller or brand |

**New Year look.** The web panel (Yönetim → Yılbaşı görünümü) switches it on and
off; the app reads the same setting as the website at start, on return to the
foreground, on pull to refresh and once a minute while open. The greeting is on
the home screen, the snow on the four tabs. It is purely decorative: colours of
buttons and prices do not change. If the setting is off, was never read, or the
server does not know it, nothing is drawn. Code: `src/features/new-year/`. Seen
only in a web preview, not on a phone.

Price and stock always come from the server. Each variant is its own product, so
choosing one replaces the screen with that product. Code:
`src/features/catalog/`.
