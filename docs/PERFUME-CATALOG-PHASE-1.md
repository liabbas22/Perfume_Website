# Perfume catalog: phase 1

Is phase ka code workspace mein apply hai. Yeh catalog/admin foundation hai; complete ecommerce migration nahi.

## Kahan kya add/change hua

| File | Kaam |
| --- | --- |
| `backend/models/Category.js` | NEW: missing Category model, slug, active status aur display order |
| `backend/models/Product.js` | Perfume fields retain; ingredients/highlights, variant validation, default price/stock derivation aur inStock |
| `backend/utils/catalogPayload.js` | NEW: allowed fields, invalid number rejection, partial update support |
| `backend/controllers/productController.js` | Perfume create/edit, public/admin listings, slug lookup, filters, import/export, archive |
| `backend/routes/productRoutes.js` | Protected admin listing aur public slug route |
| `backend/controllers/categoryController.js` | Validated CRUD; used category deletion blocked; private admin listing |
| `backend/routes/categoryRoutes.js` | Admin category route |
| `backend/middleware/errorMiddleware.js` | Invalid IDs/field casts return 400 |
| `admin/src/features/products/productForm.js` | NEW: editor state aur API payload conversion |
| `admin/src/features/products/ProductEditor.jsx` | Perfume details, variants, notes, image URLs, SEO, publication controls |
| `admin/src/features/products/ProductsPage.jsx` | Variant counts, collection flags, publication status aur archive action |
| `admin/src/App.js` | New editor/save flow; old restaurant product conversion removed |
| `admin/src/api/adminApi.js` | Protected catalog endpoints; all catalog pages load; validation errors display |
| `admin/src/constants/admin.js` | Category slug/display-order defaults; obsolete product defaults removed |
| `admin/src/features/categories/CategoryEditor.jsx` | Category slug aur ordering controls |
| `backend/utils/productAvailability.js` | Draft/archived items unavailable to old order code |
| `backend/utils/stockAlerts.js` | Product ke configured low-stock threshold ke mutabiq alert |
| `backend/controllers/cartController.js` / `orderController.js` | Old checkout rejects variant products until variant-aware inventory/order migration |
| `backend/tests/catalog.test.js` | Model, partial edit, public visibility aur category checks |
| `admin/src/features/products/ProductEditor.test.jsx` | Editor interaction aur payload preservation checks |

## Admin se pehla product

1. Backend mein apni existing `MONGO_URI` aur `JWT_SECRET` configuration use karein. Database credentials frontend mein na dalein.
2. Backend directory mein `npm run dev`; admin directory mein `npm start` run karein. Agar storefront port 3000 par hai to admin ko free port par run karein aur backend `CLIENT_URL` mein dono origins configure karein.
3. Admin ka `REACT_APP_API_URL` API suffix ke sath ho, e.g. `http://localhost:5000/api`.
4. Existing admin account se login karein. Naya account chahiye to pehle existing `seed/createAdmin.js` configuration inspect karein.
5. Categories mein `Perfumes` category create karein, active rakhein.
6. Products > Add product mein details fill karein. New products default `draft` hain.
7. Add variant se 30 ml aur 100 ml add karein. Har row ki price, stock aur SKU alag rakhein. Sirf ek default select karein.
8. Cover/gallery image URLs aur actual brand fill karein. Yeh phase URL inputs use karta hai; file upload service abhi pending hai.
9. Save karein. Review ke baad status `active` karein aur Available checked rakhein. Inactive category ke products public API par hidden rahenge.

`docs/examples/mughal-product.json` illustrative import file hai. Pehle Perfumes category banayein; phir Products > Import JSON use karein. Sample values commercial facts nahi hain; apni actual details replace karein. Reimport same slug/name/category ko update kar sakta hai; existing product ho to pehle export karein. Import partial success report deta hai, whole-file transaction nahi.

Purana `npm run seed` abhi restaurant seed hai aur products/categories delete karta hai. Is catalog setup ke liye use na karein. Is phase ne database seed ya live data modify nahi kiya.

## API contract

Public:

```http
GET /api/categories
GET /api/products?category=perfumes&productType=perfume&page=1&limit=24
GET /api/products?sort=price-asc&minPrice=1000&maxPrice=10000
GET /api/products?newArrival=true
GET /api/products?bestSeller=true
GET /api/products/slug/mughal
GET /api/products/:id
```

Price filtering/sorting uses the default variant's catalog price. Best-seller flag is editorial, not a computed sales ranking. Public products require active status, availability and an active category. Out-of-stock active products remain browsable with `inStock: false`.

Admin (Bearer token and existing `menu:manage` permission required):

```http
GET /api/products/admin?page=1&limit=100
GET /api/categories/admin
POST /api/categories
PATCH /api/categories/:id
POST /api/products
PATCH /api/products/:id
DELETE /api/products/:id
GET /api/products/admin/export
POST /api/products/admin/import
```

DELETE product archives it. Reactivate through Edit > active + Available. Category deletion is rejected while any product references it.

Example POST `/api/products` body (replace category ID):

```json
{
  "name": "Mughal",
  "slug": "mughal",
  "category": "REPLACE_WITH_CATEGORY_OBJECT_ID",
  "productType": "perfume",
  "brand": "YOUR BRAND",
  "status": "draft",
  "concentration": "EDP",
  "variants": [
    { "name": "30 ml", "size": "30 ml", "sku": "MUGHAL-30", "price": 5000, "stock": 10, "isDefault": true },
    { "name": "100 ml", "size": "100 ml", "sku": "MUGHAL-100", "price": 11000, "stock": 5 }
  ]
}
```

With variants, parent `price`, `compareAtPrice` and `stock` derive on save. No variants: send parent `price` and `stock`. Variant arrays replace the existing array; preserve each existing row's `_id` when editing. Duplicate nonempty variant SKUs are rejected within a product; global variant-SKU uniqueness is not implemented in this phase. Compare-at price must exceed selling price. Blank compare-at price becomes null. Unknown fields such as ratings are ignored.

Model fields and nested arrays are available in responses. Frontend still uses local data; a storefront mapping layer is required for fields such as `id`, `gallery`, `notes`, category label and selected variant.

## Verification

```powershell
# From backend
npm test

# From admin
npm test -- --watchAll=false --runInBand
npm run build
```

Backend tests use Mongoose validation and mocked database methods. They do not prove MongoDB connection, index deployment, live CRUD, email or payments. Run a real create/edit/read/import/archive cycle in a development database before deployment. Existing records missing slug/status need an explicit migration; no automatic data migration was run.

## Agla phase

1. Variant-aware cart and stock-safe checkout (transactions/reservations/idempotency), then remove temporary variant checkout guards.
2. Frontend API mapping and live catalog integration.
3. OTP login, profile/address/order screens and wishlist sync.
4. Shipping, payments, notifications, returns and customer reviews.
5. Media uploads, final branding, production security and live integration tests.

Existing restaurant fields remain stored for old records. Legacy discounts still enrich non-variant public products. Variant offers, order stock deduction, courier operations and variant-level low-stock notifications are pending. Admin inventory here edits quantities directly; a stock movement ledger is a later phase.
