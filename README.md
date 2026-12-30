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

GET /api/v1/products returns an array of slug, name, brand, price (decimal string), available (boolean), color and swatch (nullable). Only live products published by the current time with an active SKU qualify. In-stock variants come first, followed by price and SKU. Results use featured rank, newest publication and slug order. The collection is currently unpaginated.

For future persistence changes:

1. Submit versioned SQL to the separate `database` repository. Flyway owns schema changes and records them in `migration.flyway_schema_history`.
2. Apply the reviewed migration to the intended environment before deploying dependent code. DEV uses `ecommerce_dev` and QA uses `ecommerce_qa`.
3. Map TypeORM entities to the `app` schema and use the matching application role, such as `ecommerce_dev_app`. Keep `synchronize`, `migrationsRun` and `dropSchema` disabled.
4. Test mappings against a disposable database initialized from the same migrations. Keep admin and migration credentials outside the API.

## Optional telemetry

[AppModule](src/app.module.ts) registers NestJS Observe. Linking enables external reporting of traces, logs, metrics and errors. To opt in, run `npx @nestjs/observe link` from this repository and follow the browser prompt. Keep the generated `.env` private.
