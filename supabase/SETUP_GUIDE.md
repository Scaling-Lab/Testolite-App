# Supabase Setup Guide - 5 Minutes

Quick guide to set up Supabase backend for Testolite Performance Tracker.

## Prerequisites
- Supabase account ([sign up free](https://supabase.com))
- Existing Supabase project or create new one

## Setup Steps

### Step 1: Run Migrations (Choose One Method)

#### Option A: Dashboard (Easiest - 2 minutes)
1. Go to your Supabase project dashboard
2. Click **SQL Editor** in left sidebar
3. Click **New Query**
4. Copy entire contents of `combined_migration.sql`
5. Paste and click **Run**
6. Wait for "Success" message

#### Option B: Individual Migrations (More control)
1. Go to **SQL Editor**
2. Run each file in order:
   - `001_create_profiles_table.sql`
   - `002_create_daily_checkins_table.sql`
   - `003_create_sessions_table.sql`
   - `004_create_recommendations_table.sql`

#### Option C: Supabase CLI (For developers)
```bash
# Install CLI globally
npm install -g supabase

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Apply migrations
supabase db push
```

### Step 2: Verify Setup

1. In Supabase dashboard, go to **SQL Editor**
2. Copy contents of `verify_setup.sql`
3. Paste and **Run**
4. Check all tests show ✅ PASS

**Expected Results:**
- ✅ Tables Check: All 4 tables exist
- ✅ RLS Check: RLS enabled on all tables
- ✅ Policies Check: All 16 policies exist
- ✅ Indexes Check: All indexes created
- ✅ Score Constraints: Score constraints exist
- ✅ Unique Constraints: Listed for profiles, daily_checkins, recommendations

### Step 3: Get API Credentials

1. Go to **Project Settings** (gear icon)
2. Click **API** in left sidebar
3. Copy these values:
   - **Project URL**: `https://xxx.supabase.co`
   - **anon public key**: `eyJh...` (long string)

### Step 4: Configure App

Create `.env` file in `testolite-app/` directory:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key-here
```

### Step 5: Test in Supabase

Optional but recommended - test data insertion:

```sql
-- This will fail if RLS is working correctly (no auth.uid())
INSERT INTO profiles (user_id, timezone, goal_primary)
VALUES (gen_random_uuid(), 'UTC', 'energy');
-- Expected: "new row violates row-level security policy"

-- This is good! It means RLS is protecting data
```

## What Was Created?

### Tables (4)
| Table | Purpose | Key Features |
|-------|---------|-------------|
| `profiles` | User settings & goals | One per user, timezone, goal type |
| `daily_checkins` | Daily metrics | Scores 1-5, one per date, indexed |
| `sessions` | Protocol sessions | Duration tracking, timestamp indexed |
| `recommendations` | Daily levers | Type & status validated, one per date |

### Security
- ✅ RLS enabled on all tables
- ✅ 16 policies total (4 per table)
- ✅ Users can ONLY access their own data
- ✅ No cross-user data leakage possible

### Indexes (11)
- User ID indexes on all tables
- Date indexes for time-based queries
- Composite indexes for common query patterns
- Performance optimized for mobile app

## Next Steps

1. **Install Supabase Client**:
   ```bash
   cd testolite-app
   npm install @supabase/supabase-js
   ```

2. **Implement SupabaseSyncProvider**:
   - See `src/sync/SyncProvider.ts` for interface
   - Create implementation connecting to Supabase
   - Add authentication flow

3. **Update Repositories**:
   - Add sync calls after local DB mutations
   - Implement conflict resolution
   - Handle offline/online transitions

4. **Enable in App**:
   - Dev Menu → Toggle "Supabase Sync"
   - Test with real user accounts

## Troubleshooting

### "Permission denied" when inserting
- ✅ **This is correct!** RLS is working
- You need to be authenticated as a user
- Use Supabase Auth in the app

### Migration fails
- Check you're running them in order (001, 002, 003, 004)
- Check for duplicate tables: See `combined_migration.sql` which uses `IF NOT EXISTS`

### Can't see tables in dashboard
- Refresh the page
- Check **Table Editor** sidebar
- Run verification script

### Policies not working
- Check RLS is enabled: `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`
- Verify with `verify_setup.sql`

## Clean Start (Reset)

If you need to start over:

```sql
-- WARNING: This deletes all data and tables
DROP TABLE IF EXISTS public.recommendations CASCADE;
DROP TABLE IF EXISTS public.sessions CASCADE;
DROP TABLE IF EXISTS public.daily_checkins CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Then re-run combined_migration.sql
```

## Summary

**Setup Time**: 2-5 minutes
**Tables**: 4
**Policies**: 16
**Indexes**: 11
**Security**: Row Level Security enabled
**Status**: Ready for app integration

---

**Questions?** See `README.md` in this directory for detailed documentation.
