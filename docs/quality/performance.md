# Performance

**Nothing has been measured**, so no speed claim is made.

From the code:

- Long lists are virtualised with `FlatList`.
- Searching waits 250–350 ms after typing; pages are not requested twice.
- Images are cached by `expo-image`.
- The New Year snow is 15 flakes in three layers, each moved by one native
  animation; it stops while another page covers the tabs.
- Reviews and questions on the product screen are not virtualised (five per page).
- The home screen renders its category grid and newest products without
  virtualisation; both are small, bounded sets.

Measure start-up time and product list frame rate on a release build before
adding memoisation.
