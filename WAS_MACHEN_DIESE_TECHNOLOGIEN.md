# Was machen diese Technologien wirklich?

## Die große Frage: Brauche ich noch einen Server?

**Kurze Antwort:** Es kommt darauf an, welche Technologie du verwendest!

---

## Zwei Kategorien von Technologien

### Kategorie 1: ORMs & Query Builder (Du brauchst NOCH einen Server)

Diese Technologien sind **Bibliotheken**, die du in deinem Backend-Code verwendest:

| Technologie | Was ist das? |
|-------------|--------------|
| **Prisma** | ORM - Übersetzt JavaScript/TypeScript in SQL |
| **Drizzle** | ORM - Leichtgewichtige SQL-Abstraktion |
| **TypeORM** | ORM - Klassisches ORM mit Decorators |
| **Kysely** | Query Builder - Typsicherer SQL-Generator |

#### Wie funktioniert das?

```
[React Frontend] → [Express Server + Prisma] → [PostgreSQL Datenbank]
                         ↑
                    Du schreibst das!
```

**Beispiel mit Prisma:**
```typescript
// Du musst SELBST einen Express-Server schreiben!
const app = express();

app.get('/users', async (req, res) => {
  // Prisma übersetzt das in SQL für dich
  const users = await prisma.user.findMany();
  res.json(users);
});

app.listen(3001);
```

**Was Prisma macht:**
- `prisma.user.findMany()` → wird zu → `SELECT * FROM users`
- Du schreibst kein SQL, aber du schreibst trotzdem Server-Code!

---

### Kategorie 2: API-Generatoren (Ersetzen den Server teilweise)

Diese Technologien **generieren automatisch eine API** aus deiner Datenbank:

| Technologie | Was ist das? |
|-------------|--------------|
| **PostGraphile** | Generiert GraphQL-API automatisch |
| **Hasura** | Generiert GraphQL-API + Echtzeit |
| **PostgREST** | Generiert REST-API automatisch |

#### Wie funktioniert das?

```
[React Frontend] → [PostGraphile/Hasura/PostgREST] → [PostgreSQL Datenbank]
                              ↑
                    Kein eigener Code nötig!
```

**Du startest einfach den Dienst und hast sofort eine API!**

```bash
# PostGraphile starten - fertig!
npx postgraphile -c "postgres://localhost/test_wb"

# Jetzt hast du automatisch:
# - GET alle Benutzer
# - GET einzelner Benutzer
# - POST neuer Benutzer
# - UPDATE Benutzer
# - DELETE Benutzer
# ... für ALLE Tabellen!
```

---

## Vergleich: Wann brauche ich was?

### Du brauchst NOCH einen Server (Express, etc.) wenn:

| Situation | Warum? |
|-----------|--------|
| Komplexe Geschäftslogik | z.B. "Wenn Benutzer X kauft, sende E-Mail an Y" |
| Authentifizierung | Login, JWT-Tokens, Sessions verwalten |
| Externe APIs integrieren | Stripe, PayPal, E-Mail-Dienste |
| Dateien verarbeiten | Upload, Bildbearbeitung |
| Spezielle Berechnungen | Rabatte, Steuern, Reports |

**→ Verwende: Prisma, Drizzle, TypeORM, oder Kysely**

### Du brauchst KEINEN eigenen Server wenn:

| Situation | Warum? |
|-----------|--------|
| Einfache CRUD-Operationen | Nur Daten lesen/schreiben/ändern/löschen |
| Prototyping | Schnell eine API testen |
| Admin-Dashboards | Interne Tools ohne komplexe Logik |
| Echtzeit-Daten | Live-Updates ohne eigenen WebSocket-Code |

**→ Verwende: PostGraphile, Hasura, oder PostgREST**

---

## Praktisches Beispiel

### Szenario: Online-Shop

#### Mit Prisma (du schreibst Server-Code):
```typescript
// server.ts - DU schreibst das alles!
app.post('/orders', async (req, res) => {
  // 1. Benutzer authentifizieren
  const user = await authenticateUser(req);

  // 2. Lagerbestand prüfen
  const product = await prisma.product.findUnique({...});
  if (product.stock < req.body.quantity) {
    return res.status(400).json({ error: 'Nicht auf Lager' });
  }

  // 3. Zahlung verarbeiten (externe API)
  await stripe.charges.create({...});

  // 4. Bestellung erstellen
  const order = await prisma.order.create({...});

  // 5. E-Mail senden
  await sendOrderConfirmation(user.email, order);

  // 6. Lagerbestand aktualisieren
  await prisma.product.update({
    where: { id: product.id },
    data: { stock: product.stock - req.body.quantity }
  });

  res.json(order);
});
```

#### Mit PostGraphile (automatisch generiert):
```graphql
# Das funktioniert SOFORT ohne Code:
mutation {
  createOrder(input: {
    order: {
      userId: 1
      total: 99.99
    }
  }) {
    order {
      id
      total
    }
  }
}
```

**ABER:** Keine Lagerprüfung, keine Zahlung, keine E-Mail! Dafür brauchst du eigenen Code.

---

## Zusammenfassung

| Frage | Antwort |
|-------|---------|
| **Brauche ich einen Server mit Prisma?** | JA - Prisma ist nur eine Bibliothek für deinen Server |
| **Brauche ich einen Server mit PostGraphile?** | NEIN für einfache CRUD, JA für komplexe Logik |
| **Was ist einfacher?** | PostGraphile/Hasura für schnellen Start, Prisma für volle Kontrolle |
| **Was ist besser für Produktion?** | Kommt auf die Anforderungen an! |

---

## Empfehlung für Anfänger

1. **Lerne zuerst Prisma** - Du verstehst, wie Backend-Entwicklung funktioniert
2. **Probiere dann PostGraphile** - Du siehst, wie viel automatisiert werden kann
3. **Entscheide basierend auf deinem Projekt** - Einfach = API-Generator, Komplex = ORM + Server

---

## Die Demos in diesem Projekt

| Demo | Port | Was zeigt es? |
|------|------|---------------|
| Prisma | 3001 | Express + Prisma (du schreibst Endpoints) |
| Drizzle | 3002 | Express + Drizzle (du schreibst Endpoints) |
| TypeORM | 3003 | Express + TypeORM (du schreibst Endpoints) |
| PostGraphile | 3004 | Automatische GraphQL-API (kein eigener Code) |
| Kysely | 3005 | Express + Kysely (du schreibst Endpoints) |

**Starte PostGraphile und sieh den Unterschied:**
```bash
npm run postgraphile
# Öffne http://localhost:3004/graphiql
# → Du hast sofort eine komplette API ohne eine Zeile Code!
```
