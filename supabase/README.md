# Supabase Setup for Testolite Performance Tracker

This directory contains SQL migration files to set up the Supabase backend for cloud sync.

## Tables Created

### 1. **profiles**
- User profile information (goals, timezone, preferences)
- One profile per user (enforced with UNIQUE constraint)
- All fields required except defaults

### 2. **daily_checkins**
- Daily performance metrics (energy, drive, mood, sleep quality)
- Score validation: 1-5 enforced at database level
- One check-in per user per date (UNIQUE constraint)
- Indexed for fast date-based queries

### 3. **sessions**
- 12-minute protocol session logs
- Tracks start time, duration, completion status
- Indexed for chronological queries

### 4. **recommendations**
- Daily actionable recommendations
- Type-validated: sleep, consistency, recovery, maintain
- Status-tracked: new, accepted, dismissed
- One recommendation per user per date

## Security

All tables have **Row Level Security (RLS)** enabled with policies:
- Users can only SELECT their own data (`auth.uid() = user_id`)
- Users can only INSERT their own data
- Users can only UPDATE their own data
- Users can only DELETE their own data

**No cross-user data access is possible.**

## Prerequisites

1. **Supabase Account**: Create at [supabase.com](https://supabase.com)
2. **Supabase CLI** (optional but recommended):
   ```bash
   npm install -g supabase
   ```

## Setup Methods

### Method 1: Supabase Dashboard (Easy)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste each migration file in order:
   - `001_create_profiles_table.sql`
   - `002_create_daily_checkins_table.sql`
   - `003_create_sessions_table.sql`
   - `004_create_recommendations_table.sql`
4. Click **Run** for each file
5. Verify in **Table Editor** that all tables appear

### Method 2: Supabase CLI (Recommended for Production)

```bash
# Initialize Supabase in your project (if not already done)
supabase init

# Link to your remote project
supabase link --project-ref your-project-ref

# Apply migrations
supabase db push

# Or apply locally first for testing
supabase db reset
```

### Method 3: Single Combined Script

Run all migrations at once:

```bash
# From the supabase directory
cat migrations/*.sql | supabase db execute
```

Or via dashboard: Copy contents of `combined_migration.sql` (if created)

## Verification

After running migrations, verify in Supabase dashboard:

### Check Tables Exist
```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');
```

Expected: 4 rows

### Check RLS is Enabled
```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');
```

Expected: All should have `rowsecurity = true`

### Check Policies Exist
```sql
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations')
ORDER BY tablename, policyname;
```

Expected: 16 policies total (4 per table: SELECT, INSERT, UPDATE, DELETE)

### Test Data Isolation

1. Create a test user in Authentication
2. Insert a test record as that user
3. Try to query as a different user → should return 0 rows

## Schema Diagram

```
┌─────────────────┐
│   auth.users    │
│   (Supabase)    │
└────────┬────────┘
         │
         ├─────────────┐
         │             │
         ▼             ▼
┌──────────────┐  ┌──────────────────┐
│   profiles   │  │ daily_checkins   │
├──────────────┤  ├──────────────────┤
│ user_id (FK) │  │ user_id (FK)     │
│ timezone     │  │ date (UNIQUE)    │
│ goal_primary │  │ energy (1-5)     │
│ reminders... │  │ drive (1-5)      │
└──────────────┘  │ mood (1-5)       │
                  │ sleep_quality    │
                  │ session_comp...  │
                  └──────────────────┘
         │
         ├─────────────┐
         │             │
         ▼             ▼
┌──────────────┐  ┌──────────────────┐
│   sessions   │  │ recommendations  │
├──────────────┤  ├──────────────────┤
│ user_id (FK) │  │ user_id (FK)     │
│ started_at   │  │ date             │
│ duration_sec │  │ type (enum)      │
│ completed    │  │ status (enum)    │
└──────────────┘  └──────────────────┘
```

## Next Steps

After setting up Supabase tables:

1. **Install Supabase Client**:
   ```bash
   cd testolite-app
   npm install @supabase/supabase-js
   ```

2. **Configure Environment**:
   Create `.env` file with:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Implement Sync Provider**:
   - See `src/sync/SyncProvider.ts` for interface
   - Create `SupabaseSyncProvider` implementation
   - Update repositories to sync on mutations

4. **Enable in App**:
   - Toggle feature flag in Dev Menu
   - Test with real user authentication

## Migration Management

### Adding New Migrations

Create new files with incrementing numbers:
```bash
005_add_new_feature.sql
006_alter_table.sql
```

### Rolling Back

If you need to undo a migration:
```sql
-- Example: Drop recommendations table
DROP TABLE IF EXISTS public.recommendations CASCADE;
```

### Schema Changes

When modifying schema:
1. Create a new migration file
2. Use `ALTER TABLE` statements
3. Test locally with `supabase db reset`
4. Apply to production with `supabase db push`

## Troubleshooting

### "Permission denied" errors
- Check RLS policies are created
- Verify `auth.uid()` matches `user_id` in test data

### Unique constraint violations
- Profiles: One profile per user
- Daily check-ins: One per user per date
- Recommendations: One per user per date

### Migration fails
- Run migrations in order (001, 002, 003, 004)
- Check for existing tables: `DROP TABLE IF EXISTS` before retrying
- Verify Supabase project is active

## Support

For Supabase-specific issues:
- [Supabase Docs](https://supabase.com/docs)
- [Supabase Discord](https://discord.supabase.com)

For Testolite app integration:
- See main `README.md`
- See `QUICKSTART.md` for testing

---

**Security Note**: All tables use RLS to ensure users can only access their own data. Never disable RLS in production.
