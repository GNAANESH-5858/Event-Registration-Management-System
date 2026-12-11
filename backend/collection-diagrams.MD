# Collections and Relations (the project's "ER diagram")

The Event Registration Management System stores everything in **3 collections** in the `event_registration` database. This page shows each collection's fields, what is **embedded** inside a document, and how collections **refer** to each other. It is the MongoDB version of an ER diagram.

| Collection | Mongoose model | What it holds |
|---|---|---|
| `users` | `models/User.js` | accounts: USERs and ORGANIZERs, with BCrypt-hashed passwords |
| `events` | `models/Event.js` | events created by ORGANIZERs, with capacity and seats taken |
| `registrations` | `models/Registration.js` | one document per user per event: who registered for what, and the status |

## Why each collection exists

Each collection answers one question the application must answer. If you removed it, something would break or become impossible.

| Collection | Why it exists (its job) | Without it | Written when | Read when |
|---|---|---|---|---|
| `users` | Knows **who** can log in and with which **role** (USER or ORGANIZER). The role goes into the JWT and decides which APIs and screens a person can use. | No login, no roles, no way to say who created an event or who registered. | register | login; every protected API call (JWT check); organizer's registration overview |
| `events` | The **things people register for**: title, venue, dates, **capacity** and how many seats are already taken (`registeredCount`). Its `status` turns `FULL` automatically when capacity is reached. | There is nothing to register for, and no place to enforce the capacity rule. | ORGANIZER creates or edits an event; every registration (`registeredCount` +1, `status` → FULL) | event list (available seats); USER registers; ORGANIZER's "my events" |
| `registrations` | Records that **one user took one seat at one event**. This is the USER's "my registration status" and the ORGANIZER's "who registered" list. | Nobody could see who registered, and a USER could not see their own status. | USER registers; (optional) USER cancels | USER dashboard; ORGANIZER registration overview |

**Why `registrations` is a collection of its own** and not an array inside `events`: one event can have hundreds of registrations, a USER needs to list their own registrations across **all** events, and a unique index on `(eventId, userId)` can block double registration only when each registration is its own document.

---

## The diagram

**How to read it**

- A **box** is a collection (UPPER CASE) or an object embedded inside a document (lower case, e.g. `organizer_ref`).
- A **solid line** means **embedded**: the data is stored *inside* the parent document. No join is needed.
- A **dashed line** means **reference**: a field holds the `_id` of a document in another collection. Reading the other side needs a second query, `populate()` or a `$lookup`.
- The symbols at the line ends are the counts: `||` exactly one, `o|` zero or one, `|{` one or more, `o{` zero or more.
- Each line's label starts with its **type**: `1:1` or `1:M`. The one **M:M** relation (users ↔ events) is the pair of lines that meet at `REGISTRATIONS`; see [the M:M explanation](#11-1m-and-mm-in-this-project).
- `PK` = primary key (`_id`), `FK` = holds a reference, `UK` = unique index.

![Collections and relations of the event registration system: users, events, registrations](collections-diagram.svg)

The picture above is the file [collections-diagram.svg](collections-diagram.svg) next to this page. Open it on its own and zoom in to read the field names; it works in any browser or image viewer.

<details>
<summary><b>Edit the diagram</b> (Mermaid source)</summary>

The image was made from this Mermaid code. To change the diagram: edit the code, paste it into https://mermaid.live, then use <b>Actions → SVG</b> to download it and replace <code>collections-diagram.svg</code>. Viewers with Mermaid support (GitHub, VS Code with the "Markdown Preview Mermaid Support" extension) also draw it directly from the code below.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK "stored lowercase"
        string passwordHash "BCrypt, never returned"
        string role "USER, ORGANIZER"
        date createdAt
        date updatedAt
    }

    EVENTS {
        ObjectId _id PK
        string title
        string description
        string venue
        date startsAt
        date endsAt
        int capacity "max seats, must be > 0"
        int registeredCount "confirmed seats, starts at 0"
        string status "OPEN, FULL, CLOSED"
        object organizer FK "embedded organizer_ref"
        date createdAt
        date updatedAt
    }

    organizer_ref {
        ObjectId userId FK "users._id (ORGANIZER)"
        string name "copy of users.name"
    }

    REGISTRATIONS {
        ObjectId _id PK
        ObjectId eventId FK "events._id, unique with userId"
        ObjectId userId FK "users._id, unique with eventId"
        string eventTitle "copy for USER dashboard"
        date eventStartsAt "copy for USER dashboard"
        string userName "copy for ORGANIZER view"
        string userEmail "copy for ORGANIZER view"
        string status "CONFIRMED, CANCELLED"
        date registeredAt
        date updatedAt
    }

    EVENTS ||--|| organizer_ref : "1:1 · organizer (embedded)"
    USERS ||..o{ EVENTS : "1:M · organizer.userId"
    USERS ||..o{ REGISTRATIONS : "1:M · userId"
    EVENTS ||..o{ REGISTRATIONS : "1:M · eventId (count ≤ capacity)"
```

</details>

---

## Every relation, one row each

**Type** is the cardinality: **1:1** (one to one), **1:M** (one to many) or **M:M** (many to many), read from left to right in the "Relation" column. The next section explains each type with an example.

| # | Relation | Type | Field | Kind | Count | Example |
|---|---|---|---|---|---|---|
| 1 | users → events (organizer) | **1:M** | `events.organizer` `{ userId, name }` | **extended reference** (id + a copy of the name) | each event has exactly 1 organizer; an ORGANIZER has 0..many events; a USER has none | Ravi created "Spring Boot Workshop" and "React Basics" |
| 2 | events → organizer_ref | **1:1** | `events.organizer` | **embedded** object | exactly 1 per event | the event list shows the organizer's name without a join |
| 3 | users → registrations | **1:M** | `registrations.userId` | reference | a registration belongs to 1 user; a user has 0..many registrations | Asha registered for 2 events |
| 4 | events → registrations | **1:M**, capped | `registrations.eventId` | reference | a registration belongs to 1 event; an event has 0..`capacity` CONFIRMED registrations | an event with capacity 2 accepts Asha and Kiran, then rejects Meena |
| 5 | users ↔ events (who attends what) | **M:M** | through `registrations` | the `registrations` collection acts as the **junction table** | an event has many attendees; a user attends many events | Asha attends 2 events; one event has Asha and Kiran |
| 6 | events → seats taken | **derived value** | `events.registeredCount` | a counter kept in step with `registrations` by an atomic `$inc` | always equals the number of CONFIRMED registrations of the event | 2 registrations → `registeredCount: 2`, `status: FULL` |

---

## 1:1, 1:M and M:M in this project

| Type | Meaning | Example here | How MongoDB stores it | In the diagram (line ends) |
|---|---|---|---|---|
| **1:1** | one A has at most one B, and one B belongs to one A | an event and its **organizer_ref** | **embedded object** inside the event (`organizer: {...}`): no second collection, no join | `\|\|` on both sides |
| **1:M** | one A has many B; each B belongs to one A | an ORGANIZER and the events they **created** | a **reference** on the "many" side: each event stores `organizer.userId` | `\|\|` on the "one" side, `o{` (zero or more) on the "many" side |
| **M:M** | one A has many B, and one B has many A | **users and events**: an event has many attendees, a user attends many events | a **junction collection**, `registrations`: each document pairs one user with one event and carries details of the link (status, time) | not drawn as one line: it is the combination of lines 3 and 4 (users → registrations ← events) |

**Rules of thumb you can reuse in your own FSD project**

- **1:1** → embed it, unless the part is big or read on its own.
- **1:M with few "many"** (a handful, always shown with the parent) → embed an array.
- **1:M with many or unbounded "many"** → store a reference on the "many" side: `registrations.eventId`, `events.organizer.userId`.
- **M:M** → in SQL you need a junction table. In MongoDB, either store an array of ids on one side (e.g. `attendeeIds: [...]` in an event), or, as here, a separate collection whose documents also carry details of the link (status, registered time).

**Why users ↔ events uses a collection and not an array of ids in `events`:** an `attendeeIds` array would grow with every registration, could not hold a status per person, and would make "show me all my registrations" a scan of every event. A `registrations` collection with indexes on `userId` and `(eventId, userId)` answers both sides quickly.

---

## Embed or reference: why each choice

| Data | Choice | Why |
|---|---|---|
| an event's organizer | **extended reference** (`userId` + `name`) | the event list shows the organizer's name without a join; the `userId` is the real link, used for "my events" and to check that only the owner edits the event |
| registrations | **separate collection** | many per event, read from both sides (by user and by event), and the unique index on `(eventId, userId)` blocks double registration |
| event title / user name inside a registration | **copied values** | the USER dashboard and the ORGANIZER overview show names without a join; they are copied once, at registration time |
| seats taken | **counter on the event** (`registeredCount`) | the event list shows available seats (`capacity - registeredCount`) without counting registrations, and one atomic update enforces the capacity rule |

**SQL comparison.** In SQL the same design needs 3 tables (`users`, `events`, and `registrations` as the junction table with foreign keys to both). The structure is the same; the difference is that MongoDB keeps a copy of the organizer's name inside each event and copies of names inside each registration, so most screens need no join.

---

## The capacity rule (critical business rule)

> Event registration must close automatically when the maximum capacity is reached. Once full, no further registrations must be allowed.

This is enforced in the database with a **single atomic conditional update**, so two users clicking at the same moment cannot both take the last seat:

```js
// 1. Take a seat only if one is left (atomic: check and +1 in one step)
const event = await Event.findOneAndUpdate(
  { _id: eventId, status: "OPEN", $expr: { $lt: ["$registeredCount", "$capacity"] } },
  { $inc: { registeredCount: 1 } },
  { new: true }
);
if (!event) return res.status(400).json({ message: "Event is full or closed" });

// 2. Close the event when the last seat is taken
if (event.registeredCount >= event.capacity) {
  await Event.updateOne({ _id: event._id }, { $set: { status: "FULL" } });
}

// 3. Save the registration (the unique index blocks a second registration)
try {
  await Registration.create({ eventId, userId, status: "CONFIRMED" /* + copied fields */ });
} catch (err) {
  // duplicate: give the seat back
  await Event.updateOne({ _id: eventId }, { $inc: { registeredCount: -1 }, $set: { status: "OPEN" } });
  return res.status(409).json({ message: "Already registered for this event" });
}
```

## Indexes

| Collection | Index | Why |
|---|---|---|
| `users` | `{ email: 1 }` **unique** | no two accounts with the same email (register returns 409) |
| `events` | `{ "organizer.userId": 1 }` | ORGANIZER's "my events" |
| `events` | `{ status: 1, startsAt: 1 }` | event list: open events, soonest first |
| `registrations` | `{ eventId: 1, userId: 1 }` **unique** | a user cannot register twice for the same event |
| `registrations` | `{ userId: 1, registeredAt: -1 }` | USER's "my registrations", newest first |

---

## Check the relations yourself

Open `mongosh` (or the shell tab in MongoDB Compass / Atlas), then `use event_registration`.

**Follow a reference by hand** (two queries): a registration, then the account of the user who made it.
```js
const r = db.registrations.findOne({}, { userId: 1 })
db.users.findOne({ _id: r.userId }, { _id: 0, name: 1, email: 1, role: 1 })
```
**Expected:** the name, email and role of the user, and no password field because of the projection.

**Follow it with `$lookup`** (one query, the "join"): every registration with its event title and the attendee's email.
```js
db.registrations.aggregate([
  { $lookup: { from: "events", localField: "eventId", foreignField: "_id", as: "event" } },
  { $lookup: { from: "users",  localField: "userId",  foreignField: "_id", as: "user" } },
  { $project: { _id: 0, status: 1, event: { $first: "$event.title" }, user: { $first: "$user.email" } } }
])
```

**One-to-many, from the "one" side:** how many people registered for each event, compared with its capacity.
```js
db.events.aggregate([
  { $lookup: { from: "registrations", localField: "_id", foreignField: "eventId", as: "regs" } },
  { $project: { _id: 0, title: 1, capacity: 1, registeredCount: 1, status: 1,
                confirmed: { $size: { $filter: { input: "$regs", cond: { $eq: ["$$this.status", "CONFIRMED"] } } } } } }
])
```
**Expected:** for every event, `confirmed` equals `registeredCount`, and it is never greater than `capacity`. An event where they are equal shows `status: "FULL"`.

**Integrity check: no broken references.** Every `registrations.eventId` must exist in `events`:
```js
db.registrations.aggregate([
  { $lookup: { from: "events", localField: "eventId", foreignField: "_id", as: "e" } },
  { $match: { e: { $size: 0 } } },
  { $count: "brokenEventLinks" }
])
```
**Expected:** no output: there are no broken links. MongoDB does not enforce foreign keys like SQL does, so this kind of check, and careful application code, is how references stay correct. That is also why an event with registrations should be **closed** (`status: "CLOSED"`), not deleted.