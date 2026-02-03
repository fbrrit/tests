# Wie funktioniert die Schema-Definition bei Drizzle und TypeORM?

## Die kurze Antwort

**NEIN** - Die Schema-Definitionen im Code erstellen **NICHT automatisch** Tabellen in deiner PostgreSQL-Datenbank!

---

## Was passiert wirklich?

### In diesem Projekt gibt es ZWEI getrennte Schritte:

```
Schritt 1: Tabellen in PostgreSQL erstellen (setup-schema.js)
           ↓
           Raw SQL: CREATE TABLE users (...)
           ↓
           Tabellen existieren jetzt in der Datenbank

Schritt 2: ORM starten (drizzle-demo.ts / typeorm-demo.ts)
           ↓
           Schema-Definition beschreibt die BEREITS existierenden Tabellen
           ↓
           ORM kann jetzt typsicher damit arbeiten
```

---

## Beweis: Schau dir den Code an

### 1. Die Tabellen werden hier erstellt (`setup-schema.js`):

```javascript
// ECHTER SQL-Code der an PostgreSQL gesendet wird!
await client.query(`
  CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`);
```

**Dieses Script musst du ZUERST ausführen:**
```bash
npm run setup   # oder: node setup-schema.js
```

---

### 2. Drizzle: Schema-Definition ist nur eine "Beschreibung"

```typescript
// Das ist KEIN SQL! Das ist nur TypeScript-Code.
// Es beschreibt die Struktur, erstellt aber NICHTS in der Datenbank!

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow()
});
```

**Was macht das?**
- Gibt TypeScript Typ-Informationen
- Ermöglicht Autocompletion in deiner IDE
- Sagt Drizzle: "Hey, es gibt eine Tabelle namens 'users' mit diesen Spalten"
- **Erstellt KEINE Tabelle!**

---

### 3. TypeORM: Entity-Definition ist auch nur eine "Beschreibung"

```typescript
// Das ist auch KEIN SQL! Nur TypeScript mit Decorators.

@Entity('users')
class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;
}
```

**Und schau dir diese wichtige Zeile an:**
```typescript
const AppDataSource = new DataSource({
  // ...
  synchronize: false, // ← WICHTIG: Tabellen werden NICHT automatisch erstellt!
});
```

---

## Aber KÖNNTE es automatisch Tabellen erstellen?

### TypeORM: JA, mit `synchronize: true`

```typescript
const AppDataSource = new DataSource({
  synchronize: true, // ← GEFÄHRLICH! Ändert deine Datenbank automatisch!
});
```

**Warnung:** Das solltest du **NIEMALS in Produktion** verwenden! Es kann Daten löschen.

### Drizzle: JA, mit Migrations

```bash
npx drizzle-kit generate   # Erstellt Migration-Dateien
npx drizzle-kit migrate    # Führt Migrationen aus
```

### Prisma: JA, mit Migrations

```bash
npx prisma migrate dev     # Erstellt und führt Migrationen aus
```

---

## Der normale Workflow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ENTWICKLUNG                                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. Schema im Code definieren (TypeScript)                          │
│     └── users = pgTable('users', {...})                             │
│                                                                      │
│  2. Migration generieren (CLI-Befehl)                               │
│     └── npx drizzle-kit generate                                    │
│     └── Erstellt: migrations/0001_create_users.sql                  │
│                                                                      │
│  3. Migration ausführen (CLI-Befehl)                                │
│     └── npx drizzle-kit migrate                                     │
│     └── Führt SQL in der Datenbank aus                              │
│                                                                      │
│  4. App starten                                                      │
│     └── Schema-Definition wird für Typ-Sicherheit verwendet         │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Warum macht man das so?

### Vorteile der Trennung:

| Aspekt | Vorteil |
|--------|---------|
| **Kontrolle** | Du siehst genau welches SQL ausgeführt wird |
| **Sicherheit** | Keine versehentlichen Änderungen an der Datenbank |
| **Versionierung** | Migrations können in Git gespeichert werden |
| **Team-Arbeit** | Alle haben die gleichen Migrations |
| **Rollback** | Du kannst Änderungen rückgängig machen |

---

## Zusammenfassung

```
┌────────────────────────────────────────────────────────────────────┐
│                                                                     │
│  Schema-Definition im Code  ≠  Tabellen in der Datenbank          │
│                                                                     │
│  Die Definition sagt dem ORM nur:                                  │
│  "So sieht die Tabelle aus, die BEREITS in der DB existiert"      │
│                                                                     │
│  Um Tabellen zu erstellen brauchst du:                             │
│  • Raw SQL (wie in setup-schema.js)                                │
│  • ODER: Migrations (empfohlen)                                    │
│  • ODER: synchronize: true (nur Entwicklung, gefährlich!)          │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

---

## In diesem Projekt

```bash
# 1. Zuerst: Tabellen erstellen
npm run setup

# 2. Dann: Demo starten (nutzt die bereits existierenden Tabellen)
npm run drizzle   # oder: npm run typeorm
```

Die Schema-Definitionen in den Demo-Dateien beschreiben nur, was bereits existiert - sie erstellen nichts Neues!
