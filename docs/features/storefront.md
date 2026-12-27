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

Price and stock always come from the server. Each variant is its own product, so
choosing one replaces the screen with that product. Code:
`src/features/catalog/`.
