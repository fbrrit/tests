# JSONB Queries - Wie funktioniert das?

## Was ist JSONB?

JSONB ist ein PostgreSQL-Datentyp, der JSON-Daten in einem binären Format speichert. Das ermöglicht:
- Schnelle Abfragen auf JSON-Felder
- Indizierung von JSON-Pfaden
- Flexible, schema-lose Daten innerhalb einer relationalen Datenbank

---

## Die Test-Daten

### Users (mit `metadata` JSONB):
```json
{
  "theme": "dark",
  "language": "de",
  "notifications": {
    "email": true,
    "push": false
  },
  "tags": ["premium", "early-adopter"]
}
```

### Products (mit `attributes` JSONB):
```json
{
  "brand": "TechPro",
  "specs": {
    "ram": "16GB",
    "storage": "512GB SSD",
    "cpu": "Intel i7"
  },
  "colors": ["silver", "black"],
  "warranty_years": 2
}
```

---

## PostgreSQL JSONB Operatoren

| Operator | Bedeutung | Beispiel |
|----------|-----------|----------|
| `->` | Gibt JSON-Objekt/Array zurück | `metadata->'tags'` |
| `->>` | Gibt Text zurück | `metadata->>'theme'` |
| `?` | Enthält Key/Element? | `metadata->'tags' ? 'premium'` |
| `@>` | Enthält JSON? | `metadata @> '{"theme":"dark"}'` |
| `#>` | Pfad zu JSON | `metadata#>'{notifications,email}'` |
| `#>>` | Pfad zu Text | `metadata#>>'{notifications,email}'` |

---

## Abfragen nach ORM

### 1. Drizzle ORM

```typescript
import { sql } from 'drizzle-orm';

// Einfaches Feld abfragen (theme = 'dark')
const result = await db
  .select()
  .from(users)
  .where(sql`${users.metadata}->>'theme' = ${theme}`);

// Verschachteltes Feld (notifications.email = true)
const result = await db
  .select()
  .from(users)
  .where(sql`${users.metadata}->'notifications'->>'email' = 'true'`);

// Array enthält Element (tags enthält 'premium')
const result = await db
  .select()
  .from(users)
  .where(sql`${users.metadata}->'tags' ? 'premium'`);

// Spezifische Felder extrahieren
const result = await db
  .select({
    id: products.id,
    name: products.name,
    brand: sql<string>`${products.attributes}->>'brand'`,
    ram: sql<string>`${products.attributes}->'specs'->>'ram'`
  })
  .from(products);
```

---

### 2. TypeORM

```typescript
// Einfaches Feld abfragen
const users = await AppDataSource
  .getRepository(User)
  .createQueryBuilder('user')
  .where("user.metadata->>'theme' = :theme", { theme: 'dark' })
  .getMany();

// Array enthält Element
const users = await AppDataSource
  .getRepository(User)
  .createQueryBuilder('user')
  .where("user.metadata->'tags' ? :tag", { tag: 'premium' })
  .getMany();

// Verschachteltes Feld
const users = await AppDataSource
  .getRepository(User)
  .createQueryBuilder('user')
  .where("user.metadata->'notifications'->>'email' = :value", { value: 'true' })
  .getMany();
```

---

### 3. Prisma

```typescript
// Einfaches Feld abfragen (eingebaute Syntax)
const users = await prisma.user.findMany({
  where: {
    metadata: {
      path: ['theme'],
      equals: 'dark'
    }
  }
});

// Verschachteltes Feld
const users = await prisma.user.findMany({
  where: {
    metadata: {
      path: ['notifications', 'email'],
      equals: true
    }
  }
});

// Array enthält - braucht Raw Query
const users = await prisma.$queryRaw`
  SELECT * FROM users
  WHERE metadata->'tags' ? 'premium'
`;

// JSON enthält bestimmte Struktur
const users = await prisma.user.findMany({
  where: {
    metadata: {
      path: ['language'],
      equals: 'de'
    }
  }
});
```

---

## Vergleich der Syntax

| Abfrage | PostgreSQL | Drizzle | TypeORM | Prisma |
|---------|------------|---------|---------|--------|
| Einfaches Feld | `metadata->>'theme' = 'dark'` | `sql\`..->>'theme' = ${x}\`` | `"...->>'theme' = :x"` | `path: ['theme'], equals: x` |
| Verschachtelt | `metadata->'a'->>'b'` | `sql\`..->'a'->>'b'\`` | `"...->'a'->>'b'"` | `path: ['a','b']` |
| Array enthält | `metadata->'tags' ? 'x'` | `sql\`..->'tags' ? ${x}\`` | `"...->'tags' ? :x"` | Raw Query nötig |

---

## Ausprobieren

```bash
# 1. Datenbank neu aufsetzen (mit JSONB-Daten)
npm run setup

# 2. Prisma Client neu generieren
npx prisma generate

# 3. Demo starten
npm run drizzle   # Port 3002
npm run typeorm   # Port 3003
npm run prisma    # Port 3001

# 4. JSONB-Endpoints testen
curl http://localhost:3002/jsonb/users
curl http://localhost:3002/jsonb/users/by-theme?theme=dark
curl http://localhost:3002/jsonb/users/premium
curl http://localhost:3002/jsonb/products/by-brand?brand=TechPro
curl http://localhost:3002/jsonb/products/by-color?color=black
```

---

## Wann JSONB verwenden?

### Gut für JSONB:
- Flexible Attribute (Produkt-Specs variieren je nach Kategorie)
- Benutzer-Einstellungen/Präferenzen
- Metadata die sich oft ändert
- Daten aus externen APIs
- Feature-Flags

### Besser normale Spalten:
- Daten die oft gefiltert/sortiert werden
- Daten mit fester Struktur
- Daten die in JOINs verwendet werden
- Daten die indiziert werden müssen (geht mit JSONB, aber komplexer)

---

## Performance-Tipps

### Index auf JSONB-Feld erstellen:
```sql
-- GIN Index für flexible Abfragen
CREATE INDEX idx_users_metadata ON users USING GIN (metadata);

-- B-Tree Index für spezifischen Pfad
CREATE INDEX idx_users_theme ON users ((metadata->>'theme'));

-- Index für Array-Contains Abfragen
CREATE INDEX idx_users_tags ON users USING GIN ((metadata->'tags'));
```

---

## Zusammenfassung

| ORM | JSONB Support | Syntax |
|-----|---------------|--------|
| **Drizzle** | Gut | SQL-Template-Literals mit `sql\`...\`` |
| **TypeORM** | Gut | Query Builder mit Raw SQL Strings |
| **Prisma** | Mittel | Eingebaute `path`-Syntax, aber Raw Query für Arrays |

Alle ORMs unterstützen JSONB, aber du musst oft auf SQL-ähnliche Syntax zurückgreifen, weil JSONB-Operatoren PostgreSQL-spezifisch sind.
