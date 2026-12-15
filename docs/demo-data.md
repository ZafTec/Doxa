# Demo data

The demo catalog (`lib/server/demo/catalog.ts`) gives the store something to
show before the real supplier catalog is entered. It is clearly fake on
purpose:

- One placeholder brand, "Sample Watch Co.", and model names starting with
  "Demo". No real supplier, brand, review or press is implied.
- Every item is stored with `isDemo = true` and labelled "Demo listing" on the
  storefront. Prices and stock are made up for testing checkout.
- Super admins load, reload or remove it from Admin -> Store settings, or run
  `bun run db:seed` locally. Removing it never touches non-demo items, and
  past orders keep their own copy of what was bought.

## Photo credits

All photos are from [Unsplash](https://unsplash.com) and free to use under the
[Unsplash License](https://unsplash.com/license). They are hot-linked from
`images.unsplash.com`, as Unsplash asks.

| Photo | By |
| ----- | -- |
| [Silver and black analog watch](https://unsplash.com/photos/z6lNa2jYaVw) | Laurenz Heymann |
| [Black chronograph](https://unsplash.com/photos/ccncRDICVNk) | Dmitry Nucky Thompson |
| [Watch on a wooden table](https://unsplash.com/photos/dXXAW0D4Z28) | Jayrome Balicol |
| [Black watch without numerals](https://unsplash.com/photos/Q8Szeb97fxA) | Bruno Nascimento |
| [Mechanical watch on white](https://unsplash.com/photos/brqTWpFkmSQ) | Saif71.com |
| [Silver and gold chronograph](https://unsplash.com/photos/Ymh6T-HAJEs) | Gilles De Muynck |
| [Gold and white watch](https://unsplash.com/photos/htsyf4VLCP0) | Gilles De Muynck |
| [Automatic watch](https://unsplash.com/photos/85dYiuMg7yU) | L N |
| [Three watches on a table](https://unsplash.com/photos/AVSxYIcBxoM) | Jonas B |
