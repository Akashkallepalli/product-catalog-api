# Product Catalog API (Redis Caching + Rate Limiting)

High-performance REST API for managing a product catalog using **MongoDB** for persistence, **Redis** for read caching, and Redis-backed IP-based **rate limiting** for stability.

## Highlights

- RESTful CRUD for products: create, list (paginated), get by id, update, delete.
- Redis caching for read-heavy GET endpoints with a configurable TTL (default: 60s).
- Cache invalidation on create/update/delete to prevent stale reads.
- Global rate limiting: default 100 requests/minute/IP using Redis (`INCR` + `EXPIRE`).
- Health endpoint that checks API + MongoDB + Redis.
- Dockerized one-command setup (API + MongoDB + Redis) with health checks.
- Unit + integration tests (validation, caching behavior, rate limiting).

---

## Tech stack

- Node.js + Express
- MongoDB + Mongoose
- Redis (ioredis)
- Jest + Supertest
- Docker + Docker Compose

---

## Quick start (Docker Compose)

### 1) Clone

```bash
git clone https://github.com/Akashkallepalli/product-catalog-api.git
cd product-catalog-api
```

### 2) Configure environment

```bash
cp .env.example .env
```

> Tip: For Docker Compose, defaults are already set in `docker-compose.yml`.

### 3) Start the stack

```bash
docker-compose up -d --build
```

### 4) Verify health

```bash
curl http://localhost:3000/health
```

Expected: HTTP 200 when API can reach MongoDB and Redis.

### 5) View logs

```bash
docker-compose logs -f app
```

### 6) Stop

```bash
docker-compose down
```

---

## Running locally (without Docker)

Prerequisites:
- Node.js 18+
- MongoDB running locally
- Redis running locally

```bash
npm install
cp .env.example .env
# edit .env to point to localhost services
npm run dev
```

---

## API endpoints

Base URL: `http://localhost:3000`

### Health

- `GET /health`

### Create product

- `POST /api/products`

Request body:

```json
{
  "name": "string",
  "description": "string",
  "price": 10.5,
  "category": "string",
  "sku": "string",
  "stock": 100
}
```

Responses:
- `201 Created` + created product object
- `400 Bad Request` for validation errors

Example:

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name":"Demo Laptop",
    "description":"Powerful demo machine",
    "price":1299.99,
    "category":"Electronics",
    "sku":"DEMO-LAPTOP-001",
    "stock":20
  }'
```

### List products (paginated)

- `GET /api/products?page=1&limit=10`

Response:

```json
{
  "products": ["..."],
  "total": 10,
  "page": 1,
  "limit": 10
}
```

Caching:
- Cached by `(page, limit)`.
- Response includes `X-Cache: HIT|MISS`.

Example:

```bash
curl -i "http://localhost:3000/api/products?page=1&limit=5"
```

### Get product by id

- `GET /api/products/:id`

Caching:
- Cached by product id.
- Response includes `X-Cache: HIT|MISS`.

Example:

```bash
curl -i http://localhost:3000/api/products/<PRODUCT_ID>
```

### Update product

- `PUT /api/products/:id`

Example:

```bash
curl -X PUT http://localhost:3000/api/products/<PRODUCT_ID> \
  -H "Content-Type: application/json" \
  -d '{"price": 1399.99, "stock": 12}'
```

Cache invalidation:
- Invalidates `products:id:<id>` and all list caches (`products:all:*`).

### Delete product

- `DELETE /api/products/:id`

Response:
- `204 No Content`

Example:

```bash
curl -i -X DELETE http://localhost:3000/api/products/<PRODUCT_ID>
```

Cache invalidation:
- Invalidates `products:id:<id>` and all list caches (`products:all:*`).

---

## Caching strategy (Redis)

### What is cached

- `GET /api/products` (paginated list)
- `GET /api/products/:id` (single product)

### TTL

- Controlled by `CACHE_TTL` (seconds).
- Default: `60` seconds.

### Cache keys

- List: `products:all:page:<page>:limit:<limit>`
- Detail: `products:id:id:<mongoObjectId>`

### Invalidation

- On `POST/PUT/DELETE`, list cache is cleared using pattern delete: `products:all:*`.
- On `PUT/DELETE`, the specific product cache key is deleted as well.

---

## Rate limiting strategy (Redis)

### Policy

- Default: **100 requests per minute per IP**.
- Configurable via:
  - `RATE_LIMIT_WINDOW` (ms, default `60000`)
  - `RATE_LIMIT_MAX_REQUESTS` (default `100`)

### Algorithm

Fixed-window counter using Redis:
- `INCR rate_limit:<ip>` for every request
- `EXPIRE rate_limit:<ip> <windowSeconds>` on first request

### Response headers

For every request:
- `RateLimit-Limit`
- `RateLimit-Remaining`
- `RateLimit-Reset` (seconds)

When limited (`429 Too Many Requests`):
- `Retry-After` header (seconds)

---

## Validation & error handling

### Validation

- Request bodies validated using Joi:
  - `name`, `price`, `category`, `sku`, `stock` required on create
  - `price` and `stock` must be non-negative
  - `sku` must be unique
- Pagination params validated:
  - `page >= 1`, `limit >= 1`, `limit <= 100`

### Error handling

Centralized error handler maps common failures:
- `400` for validation errors / invalid ObjectId
- `404` when product not found
- `429` when rate limit exceeded
- `500` for unexpected errors

---

## Seeding

On startup, if the `products` collection is empty, the API inserts at least 10 realistic sample products.

You can also seed manually:

```bash
# inside docker
docker-compose exec app npm run seed

# or locally
npm run seed
```

---

## Testing

### Run all tests

```bash
# inside docker
docker-compose exec app npm test
```

### Unit tests

```bash
docker-compose exec app npm run test:unit
```

### Integration tests

Integration tests expect MongoDB + Redis to be running.

```bash
docker-compose exec app npm run test:integration
```

---

## Demo script (video-friendly)

1. `docker-compose up -d --build`
2. `curl http://localhost:3000/health`
3. List products twice to show cache:
   - `curl -i "http://localhost:3000/api/products?page=1&limit=5"`
   - repeat and show `X-Cache: HIT`
4. Create a product (POST), then list again to show cache invalidation.
5. Rate limiting demo:
   - temporarily set `RATE_LIMIT_MAX_REQUESTS=5` in `.env` or compose env
   - restart: `docker-compose down && docker-compose up -d --build`
   - hit `/health` 6 times and show `429` + `Retry-After`

---

## Project structure

```text
src/
  app.js
  config/
    database.js
    environment.js
    redis.js
  middlewares/
    cache.js
    errorHandler.js
    rateLimiter.js
    validation.js
  models/
    Product.js
  routes/
    products.js
  seeds/
    seedDatabase.js
  services/
    cacheService.js
    productService.js
    rateLimitService.js
  utils/
    logger.js
    validators.js
tests/
  setup.js
  unit/
  integration/
```

---

## Environment variables

See `.env.example`.

Common ones:

- `PORT=3000`
- `MONGO_URI=mongodb://admin:password@mongo:27017/product_catalog?authSource=admin`
- `REDIS_HOST=redis`
- `REDIS_PORT=6379`
- `CACHE_TTL=60`
- `RATE_LIMIT_WINDOW=60000`
- `RATE_LIMIT_MAX_REQUESTS=100`
- `LOG_LEVEL=info`

---

## License

MIT
