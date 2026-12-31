# Premium Ecommerce · Backend

NestJS 12 API for the Premium Ecommerce storefront. GET /api/v1/products reads published products from PostgreSQL through TypeORM. The sample GET / route remains available.

## Run locally

Use Node.js 24.15 or newer in the 24.x series and npm 11. Run these commands from the directory containing this README.

```sh
npm ci
# On first setup, copy .env.example to .env and set DB_PASSWORD for the DEV app role.
npm run start:dev
```

Open [localhost:3000](http://localhost:3000/) or run this check in another terminal.

```sh
curl -i http://localhost:3000/
```

Expect HTTP 200 and `Hello World!`. Startup requires the migrated DEV database. The development server restarts when source files change.

To change the port in PowerShell, set `$env:PORT = '3001'` before starting Nest. The application reads `PORT` from the process environment and defaults to 3000.

## API documentation

Open [Swagger UI](http://localhost:3000/api/docs) and expand Products to try GET /api/v1/products. The [OpenAPI JSON](http://localhost:3000/api/docs-json) describes the response schema. Set NODE_ENV=production to disable both routes.

## Develop and verify

| Command | Purpose |
| --- | --- |
| `npm run start:debug` | Start in watch mode with the Node debugger |
| `npm run lint` | Check source and tests with Oxlint |
| `npm test -- --runInBand` | Run Jest unit tests once |
| `npm run test:e2e -- --runInBand` | Exercise the HTTP app with Supertest |
| `npm run test:cov` | Generate a coverage report |
| `npm run build` | Compile the application into `dist/` |
| `npm run start:prod` | Run the compiled server after building |

Start with [main.ts](src/main.ts) for server startup and [app.module.ts](src/app.module.ts) for module registration. The [controller](src/app.controller.ts) delegates to the [service](src/app.service.ts). Unit tests live beside the source. The [HTTP test](test/app.e2e-spec.ts) documents the current response.

## Database integration

The project uses a database-first workflow. TypeORM, the NestJS integration, PostgreSQL driver and configuration package are dependencies. Connections default to read-only transactions. Automatic schema changes and extension installation are disabled.

GET /api/v1/products returns an array of slug, name, brand, price (decimal string), available (boolean), color, swatch and image (nullable). Only live products published by the current time with an active SKU qualify. In-stock variants come first, followed by price and SKU. Results use featured rank, newest publication and slug order. The response remains an array. Invalid query parameters listed below return HTTP 400.

| Parameter | Accepted values | Default |
| --- | --- | --- |
| minPrice, maxPrice | Inclusive displayed price bounds, up to two decimal places | Unbounded |
| category | Exact slug from GET /api/v1/categories, direct memberships only | All |
| q | Literal case-insensitive substring of product name or brand, up to 100 characters | Empty |
| inStock | true or false | false |
| sort | featured, newest, price-asc, price-desc | featured |
| limit | 1 to 100 | 100 |
| offset | 0 to 1000000 | 0 |

Price sorting uses the displayed SKU. Publication time and slug break ties. Example request: GET /api/v1/products?q=shirt&inStock=true&sort=price-asc&limit=12&offset=0.

For future persistence changes:

1. Submit versioned SQL to the separate `database` repository. Flyway owns schema changes and records them in `migration.flyway_schema_history`.
2. Apply the reviewed migration to the intended environment before deploying dependent code. DEV uses `ecommerce_dev` and QA uses `ecommerce_qa`.
3. Map TypeORM entities to the `app` schema and use the matching application role, such as `ecommerce_dev_app`. Keep `synchronize`, `migrationsRun` and `dropSchema` disabled.
4. Test mappings against a disposable database initialized from the same migrations. Keep admin and migration credentials outside the API.

## Optional telemetry

[AppModule](src/app.module.ts) registers NestJS Observe. Linking enables external reporting of traces, logs, metrics and errors. To opt in, run `npx @nestjs/observe link` from this repository and follow the browser prompt. Keep the generated `.env` private.

## Local product images

From the backend root, use an existing app.product_images.object_key and a local image you have permission to publish. The example key is the first view of the DEV fixture. Replace the file path with your source file.

```powershell
npm run image:import -- demo/demo-arles-classic-shirt/0 "D:\photos\shirt.jpg"
```

The CLI accepts single-frame JPEG, PNG or WebP files up to 15 MiB and 40 million pixels. It applies EXIF orientation, fits the image inside a 4:5 canvas and writes 160, 480 and 1200 pixel wide WebP files. Identical output shares a digest. Reimporting an object key updates its reference after all files are ready. No database credentials or database writes are involved.

Run the CLI and API from the same directory. Storage defaults to storage/images, excluded from Git. To override it, export COTE_IMAGE_DIR in both processes. Only import public media. The image route serves files by digest with a one-year immutable cache. Older versions remain accessible until removed and caches expire.

The product list prefers images linked to the selected SKU, then other product images in position order. The image field contains alt, thumbnail, card and large, or null when no reference exists.

## Product details

GET /api/v1/products/{slug} returns published product details, optional care instructions and active variants. The first variant matches the list price. Variant images start with SKU-specific views, followed by remaining product views. An unavailable slug returns 404. Both endpoints expose compareAt as a nullable decimal string for the displayed SKU and availability as a boolean.

## Local product creation

Run npm run start:dev with a local ecommerce_dev database through V008. POST /api/v1/admin/products accepts multipart fields from loopback connections with a local HTTP Origin (localhost or 127.0.0.1 on 4200, 4300, 4000 or the backend port). NODE_ENV must be development (default) or local. This is a trusted workstation feature. Local processes can submit requests without user authentication. Never expose the development proxy to other machines. Send product as JSON text and up to three images under images (15 MiB each). See Swagger for an example. Drafts can omit photos. Publishing requires a photo. Product photos share the same order across all variants. Only upload public-safe content, including drafts. Files are content-addressed and may persist after rollback, but failed creations remove their key references.

The transaction reuses case-insensitive brand and category names or creates them when missing. Each variant needs a unique SKU, a decimal price string and nonnegative integer stock. Positive stock creates a receipt. Duplicate SKUs or slugs return 409 and roll back database changes. Other operations keep their read-only default.
