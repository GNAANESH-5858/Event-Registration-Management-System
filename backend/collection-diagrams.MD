# Collections Diagram

Database: MongoDB (`event_registration`)

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password "hashed"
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
        int capacity
        int registeredCount
        string status "OPEN, FULL, CLOSED"
        object organizer "userId and name"
        date createdAt
        date updatedAt
    }
    REGISTRATIONS {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId userId FK
        string eventTitle
        date eventStartsAt
        string userName
        string userEmail
        string status "CONFIRMED, CANCELLED"
        date registeredAt
        date updatedAt
    }

    USERS ||--o{ EVENTS : organizes
    USERS ||--o{ REGISTRATIONS : makes
    EVENTS ||--o{ REGISTRATIONS : has
```

## Critical business rule
When `registeredCount` reaches `capacity`, the event becomes `FULL` and no more registrations are allowed.