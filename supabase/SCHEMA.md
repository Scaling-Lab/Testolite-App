# Testolite Database Schema

## Entity Relationship Diagram

```
┌─────────────────────────────────┐
│       auth.users                │
│       (Supabase Auth)           │
│  ┌───────────────────────────┐  │
│  │ id (uuid, PK)             │  │
│  │ email                     │  │
│  │ created_at                │  │
│  └───────────────────────────┘  │
└──────────────┬──────────────────┘
               │
               │ (user_id FK, ON DELETE CASCADE)
               │
       ┌───────┼───────┬──────────┬──────────┐
       │       │       │          │          │
       ▼       ▼       ▼          ▼          ▼
┌──────────────────────────────────────────────────────────┐
│                      profiles                            │
├──────────────────────────────────────────────────────────┤
│ id                 UUID PK                               │
│ user_id            UUID FK → auth.users UNIQUE           │
│ created_at         TIMESTAMPTZ                           │
│ timezone           TEXT (default: UTC)                   │
│ goal_primary       TEXT CHECK(IN energy|drive|body...)   │
│ reminders_enabled  BOOLEAN (default: false)              │
└──────────────────────────────────────────────────────────┘
       │
       │
┌──────────────────────────────────────────────────────────┐
│                  daily_checkins                          │
├──────────────────────────────────────────────────────────┤
│ id                 UUID PK                               │
│ user_id            UUID FK → auth.users                  │
│ date               DATE UNIQUE(user_id, date)            │
│ energy             SMALLINT CHECK(1-5)                   │
│ drive              SMALLINT CHECK(1-5)                   │
│ mood               SMALLINT CHECK(1-5)                   │
│ sleep_quality      SMALLINT CHECK(1-5)                   │
│ session_completed  BOOLEAN                               │
│ note               TEXT (nullable)                       │
│ created_at         TIMESTAMPTZ                           │
│                                                           │
│ INDEXES:                                                 │
│   - idx_daily_checkins_user_id                          │
│   - idx_daily_checkins_date (DESC)                      │
│   - idx_daily_checkins_user_date (DESC)                 │
└──────────────────────────────────────────────────────────┘
       │
       │
┌──────────────────────────────────────────────────────────┐
│                      sessions                            │
├──────────────────────────────────────────────────────────┤
│ id                 UUID PK                               │
│ user_id            UUID FK → auth.users                  │
│ started_at         TIMESTAMPTZ                           │
│ duration_seconds   INTEGER CHECK(>= 0)                   │
│ completed          BOOLEAN (default: true)               │
│ created_at         TIMESTAMPTZ                           │
│                                                           │
│ INDEXES:                                                 │
│   - idx_sessions_user_id                                │
│   - idx_sessions_started_at (DESC)                      │
│   - idx_sessions_user_started (DESC)                    │
└──────────────────────────────────────────────────────────┘
       │
       │
┌──────────────────────────────────────────────────────────┐
│                  recommendations                         │
├──────────────────────────────────────────────────────────┤
│ id                 UUID PK                               │
│ user_id            UUID FK → auth.users                  │
│ date               DATE UNIQUE(user_id, date)            │
│ type               TEXT CHECK(IN sleep|consistency|...)  │
│ title              TEXT                                  │
│ body               TEXT                                  │
│ status             TEXT CHECK(IN new|accepted|dismissed) │
│ created_at         TIMESTAMPTZ                           │
│                                                           │
│ INDEXES:                                                 │
│   - idx_recommendations_user_id                         │
│   - idx_recommendations_date (DESC)                     │
│   - idx_recommendations_user_date (DESC)                │
│   - idx_recommendations_status (WHERE status='new')     │
└──────────────────────────────────────────────────────────┘
```

## Table Details

### profiles
**Purpose**: User settings and preferences
**Cardinality**: One per user (UNIQUE constraint on user_id)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Auto-generated |
| user_id | UUID | FK, UNIQUE | Reference to auth.users |
| created_at | TIMESTAMPTZ | NOT NULL | When profile created |
| timezone | TEXT | NOT NULL | User timezone (default: UTC) |
| goal_primary | TEXT | NOT NULL, CHECK | Primary goal: energy\|drive\|body\|confidence\|performance |
| reminders_enabled | BOOLEAN | NOT NULL | Whether daily reminders enabled |

**Relationships**: 1:1 with auth.users

---

### daily_checkins
**Purpose**: Daily performance metrics and self-assessment
**Cardinality**: One per user per date (UNIQUE constraint)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Auto-generated |
| user_id | UUID | FK | Reference to auth.users |
| date | DATE | NOT NULL, UNIQUE(user_id, date) | Check-in date (YYYY-MM-DD) |
| energy | SMALLINT | NOT NULL, CHECK(1-5) | Energy level score |
| drive | SMALLINT | NOT NULL, CHECK(1-5) | Drive/motivation score |
| mood | SMALLINT | NOT NULL, CHECK(1-5) | Mood score |
| sleep_quality | SMALLINT | NOT NULL, CHECK(1-5) | Sleep quality score |
| session_completed | BOOLEAN | NOT NULL | Whether protocol session completed |
| note | TEXT | NULLABLE | Optional user notes |
| created_at | TIMESTAMPTZ | NOT NULL | When check-in submitted |

**Relationships**: N:1 with auth.users
**Indexes**: user_id, date DESC, composite(user_id, date DESC)

---

### sessions
**Purpose**: Track 12-minute protocol session completions
**Cardinality**: Many per user

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Auto-generated |
| user_id | UUID | FK | Reference to auth.users |
| started_at | TIMESTAMPTZ | NOT NULL | When session started |
| duration_seconds | INTEGER | NOT NULL, CHECK(>= 0) | Session duration in seconds |
| completed | BOOLEAN | NOT NULL | Whether session completed |
| created_at | TIMESTAMPTZ | NOT NULL | Record creation time |

**Relationships**: N:1 with auth.users
**Indexes**: user_id, started_at DESC, composite(user_id, started_at DESC)

---

### recommendations
**Purpose**: Daily actionable recommendations based on user data
**Cardinality**: One per user per date (UNIQUE constraint)

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Auto-generated |
| user_id | UUID | FK | Reference to auth.users |
| date | DATE | NOT NULL, UNIQUE(user_id, date) | Recommendation date |
| type | TEXT | NOT NULL, CHECK | Type: sleep\|consistency\|recovery\|maintain |
| title | TEXT | NOT NULL | Recommendation title |
| body | TEXT | NOT NULL | Recommendation body text |
| status | TEXT | NOT NULL, CHECK | Status: new\|accepted\|dismissed |
| created_at | TIMESTAMPTZ | NOT NULL | When recommendation created |

**Relationships**: N:1 with auth.users
**Indexes**: user_id, date DESC, composite(user_id, date DESC), partial(status WHERE new)

---

## Row Level Security (RLS)

All tables have RLS enabled with identical policy patterns:

### Policy Structure (Per Table)
1. **SELECT**: `WHERE auth.uid() = user_id`
2. **INSERT**: `WITH CHECK auth.uid() = user_id`
3. **UPDATE**: `USING auth.uid() = user_id WITH CHECK auth.uid() = user_id`
4. **DELETE**: `USING auth.uid() = user_id`

**Result**: Users can ONLY access their own data. Cross-user access impossible.

---

## Data Types & Constraints

### Enumerations (Enforced via CHECK)

**goal_primary**:
- `energy` - Optimize for energy levels
- `drive` - Optimize for motivation/drive
- `body` - Optimize for physical performance
- `confidence` - Optimize for confidence
- `performance` - Optimize for overall performance

**recommendation type**:
- `sleep` - Sleep quality intervention
- `consistency` - Protocol consistency reminder
- `recovery` - Recovery/rest recommendation
- `maintain` - Maintain current protocol

**recommendation status**:
- `new` - Not yet reviewed by user
- `accepted` - User accepted recommendation
- `dismissed` - User dismissed recommendation

### Score Validation
All scores (energy, drive, mood, sleep_quality) validated at DB level:
```sql
CHECK (score >= 1 AND score <= 5)
```

### Unique Constraints
- `profiles.user_id` - One profile per user
- `daily_checkins(user_id, date)` - One check-in per user per day
- `recommendations(user_id, date)` - One recommendation per user per day

---

## Indexes Strategy

### Primary Indexes
- All tables: `user_id` (for user-based queries)
- All time-series: `date DESC` or `timestamp DESC` (for recent queries)

### Composite Indexes
- `(user_id, date DESC)` - Common pattern: user's recent data
- `(user_id, started_at DESC)` - User's recent sessions

### Partial Indexes
- `recommendations.status WHERE status = 'new'` - Optimize for unread recommendations

### Performance Notes
- Indexes support DESC ordering (most recent first)
- Composite indexes reduce query time for filtered + sorted queries
- Partial index on 'new' recommendations saves space

---

## Cascade Behavior

All foreign keys use `ON DELETE CASCADE`:
- When a user is deleted from `auth.users`
- All their data is automatically deleted
- Maintains referential integrity
- No orphaned records

---

## Migration Sequence

Correct order for creation:
1. `profiles` - Base user data
2. `daily_checkins` - Performance metrics
3. `sessions` - Protocol tracking
4. `recommendations` - Generated insights

All have dependency on `auth.users` (provided by Supabase).

---

## Storage Estimates

Approximate storage per user per year:

| Table | Records/Year | Size/Record | Total/User/Year |
|-------|--------------|-------------|-----------------|
| profiles | 1 | ~200 bytes | 200 bytes |
| daily_checkins | 365 | ~300 bytes | ~110 KB |
| sessions | ~250 | ~150 bytes | ~38 KB |
| recommendations | 365 | ~500 bytes | ~183 KB |
| **TOTAL** | | | **~331 KB** |

**Note**: Very lightweight. 1000 active users = ~331 MB/year.

---

## Query Patterns

### Common Queries (Optimized by Indexes)

**Recent check-ins for user**:
```sql
SELECT * FROM daily_checkins
WHERE user_id = :user_id
ORDER BY date DESC
LIMIT 30;
-- Uses: idx_daily_checkins_user_date
```

**Last 7 days for system status**:
```sql
SELECT * FROM daily_checkins
WHERE user_id = :user_id
  AND date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC;
-- Uses: idx_daily_checkins_user_date
```

**Today's recommendation**:
```sql
SELECT * FROM recommendations
WHERE user_id = :user_id
  AND date = CURRENT_DATE;
-- Uses: idx_recommendations_user_date
```

**Unread recommendations**:
```sql
SELECT * FROM recommendations
WHERE user_id = :user_id
  AND status = 'new'
ORDER BY date DESC;
-- Uses: idx_recommendations_status
```

---

## Security Model

### Defense in Depth
1. **Network**: Supabase API over HTTPS only
2. **Authentication**: JWT tokens from Supabase Auth
3. **Authorization**: RLS policies enforce user isolation
4. **Validation**: CHECK constraints enforce data integrity

### Attack Surface
- ✅ SQL Injection: Not possible (parameterized queries)
- ✅ Cross-user access: Prevented by RLS
- ✅ Data tampering: Prevented by constraints
- ✅ Unauthorized writes: Prevented by RLS policies

---

For implementation details, see migration files in `supabase/migrations/`.
