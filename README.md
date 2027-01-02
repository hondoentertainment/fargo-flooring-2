# Fargo Flooring

Fill in one form and get three matching pieces for a flooring product: a letter-size flyer, a square social post and a tri-panel brochure. Live at [fargo-flooring-2.vercel.app](https://fargo-flooring-2.vercel.app).

## What it does

- **Live preview** of all three pieces, at true proportions, on desktop and phone.
- **A code customers can scan.** Enter how much a box covers and the flyer and brochure carry a QR code. It opens a page where the customer types in their room sizes and sees boxes, waste and material cost, then sends the list to the shop. The product travels inside the link, so no database or account is needed.
- **Export** one image, all three as a ZIP, or every saved product at once. Flyers print portrait and brochures landscape.
- **Saved products** kept in your browser, photos included, with a backup file you can restore on another computer.
- **Pre-export check** for sample contact details or photos left in place.
- **Blank specifications are left off.** Nothing about a product is filled in for you.
- **Optional:** accounts with a cloud portfolio, and AI drafts of the name and description.

| Route | Page |
|---|---|
| `/` | Landing page |
| `/generator` | Flyer, post and brochure maker |
| `/floor#…` | Customer page opened by the printed code |
| `/dashboard` | Cloud portfolio (signed in) |

## Run it

```bash
npm install
npm run dev
```

No keys are needed for the maker. Optional features are listed in [`.env.example`](.env.example) and stay hidden until configured. The AI and payment endpoints in `api/` are Vercel functions, so use `vercel dev` to run them locally.

## Check it

```bash
npm run check      # lint, unit tests, build
npm run test:e2e   # browser tests: real exports, print sizes, phone layout
```

Install the test browser once with `npx playwright install chromium`, or set `CHROMIUM_PATH` to one you have.

## Layout

```
src/App.jsx          the maker: state, export and print
src/components/      form, saved products, review dialog, the three designs, landing page
src/lib/product.js   field limits, defaults, pre-export checks, file names
src/lib/quote.js     room sizes, waste, boxes and cost
src/lib/share.js     the customer link and its QR code
src/lib/storage.js   drafts, saved products, backup files
src/lib/export.js    PNG and ZIP output
api/                 AI drafts, Stripe checkout
supabase/            database tables and access rules
```

Designs are listed once in `src/lib/assets.js`; adding one there adds it to the menu, review and exports.

## Known limits

- Browser storage holds roughly 5 MB, about ten products with their own photos. The app says so when it is full.
- A printed code keeps the price it was made with. Reprint the flyer when the price changes.
- The Pro plan is off by default: checkout exists, but nothing yet grants the plan after payment.

## Deploying

Vercel deploys the `main` branch. (`master` is an older copy.)
