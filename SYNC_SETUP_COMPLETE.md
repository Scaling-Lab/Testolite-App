# Complete Supabase Sync Setup - Implementation Complete ✅

## What Was Implemented

### 1. Database Schema (Cloud)
- ✅ All 4 tables with `updated_at` timestamps
- ✅ Automatic `updated_at` triggers on all tables
- ✅ Row Level Security (RLS) enabled
- ✅ RLS policies for SELECT, INSERT, UPDATE, DELETE
- ✅ Indexes on `user_id`, `date`, and `updated_at`
- ✅ Helper view `user_sync_status` for sync monitoring

**File**: `/tmp/supabase_schema.sql`

### 2. Local Database Schema (WatermelonDB)
- ✅ Schema version upgraded from 1 → 2
- ✅ Added `updated_at` (number/timestamp) to all tables
- ✅ Added `dirty` (boolean) to all tables for sync tracking
- ✅ Migration script for seamless schema upgrade

**Files**:
- `src/data/schema.ts`
- `src/data/migrations.ts`
- `src/data/database.ts`

### 3. Model Updates
- ✅ All 4 models updated with sync fields:
  - Profile
  - DailyCheckin
  - Session
  - Recommendation

**Files**: `src/data/models/*.ts`

### 4. Dirty Tracking in Repositories
- ✅ ProfileRepository: Sets `dirty=true` and `updated_at=now()` on create/update
- ✅ CheckinRepository: Sets `dirty=true` and `updated_at=now()` on create/update
- ✅ SessionRepository: Sets `dirty=true` and `updated_at=now()` on create/update
- ✅ RecommendationRepository: Sets `dirty=true` and `updated_at=now()` on create/update

**Files**: `src/data/repositories/*.ts`

### 5. SupabaseSyncProvider - Full Implementation
- ✅ **pushLocalChanges()**:
  - Queries all dirty records from local DB
  - Upserts to Supabase
  - Clears dirty flag on success
  - Handles conflicts at database level (UNIQUE constraints)

- ✅ **pullRemoteChanges()**:
  - Fetches records updated since last sync
  - Implements "last write wins" using `updated_at` timestamps
  - Creates new records if they don't exist locally
  - Updates existing records only if remote is newer
  - Clears dirty flag on pulled records

- ✅ Real-time subscriptions ready
- ✅ Enable/disable sync
- ✅ Last sync timestamp tracking

**File**: `src/sync/SupabaseSyncProvider.ts`

### 6. Dependencies
- ✅ Installed `react-native-url-polyfill`
- ✅ Added URL polyfill import to `src/config/supabase.ts`

---

## Setup Instructions

### Step 1: Apply Database Schema to Supabase

1. Go to your Supabase Dashboard SQL Editor:
   ```
   https://supabase.com/dashboard/project/ngcjoigbfnzzfnuvbfzg/sql/new
   ```

2. Copy the entire contents of `/tmp/supabase_schema.sql`

3. Paste into SQL Editor and click **Run**

4. Verify tables were created:
   ```sql
   SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public'
   AND table_name IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');
   ```

### Step 2: Get Supabase Anon Key

1. Go to Project Settings → API:
   ```
   https://supabase.com/dashboard/project/ngcjoigbfnzzfnuvbfzg/settings/api
   ```

2. Copy the **anon/public** key (starts with `eyJh...`)
   - ⚠️ **DO NOT** use the service_role key

### Step 3: Update .env File

Edit `.env` file:
```bash
EXPO_PUBLIC_SUPABASE_URL=https://ngcjoigbfnzzfnuvbfzg.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJh...your-actual-anon-key-here
EXPO_PUBLIC_ENABLE_SUPABASE_SYNC=true
```

### Step 4: Clear App Cache and Restart

```bash
cd "/Users/melon/Desktop/Testolite App/testolite-app"
npm start -- --clear
```

Press `i` for iOS or `a` for Android

### Step 5: Sign Up / Sign In

In the app, you need to authenticate before syncing:

```typescript
import { AuthService } from './src/services/AuthService';

const authService = new AuthService();

// Sign up
await authService.signUpWithEmail('you@example.com', 'password123');

// OR sign in if already registered
await authService.signInWithEmail('you@example.com', 'password123');
```

### Step 6: Enable Sync in Dev Menu

1. Open app
2. Tap ⚙ (Dev Menu icon) on Home screen
3. Scroll to **Supabase Sync** section
4. Toggle **Enable Sync** → ON
5. Tap **Sync Now**
6. You should see "Success" alert

### Step 7: Verify Sync Worked

**In App:**
- Dev Menu shows "Last synced: [timestamp]"

**In Supabase Dashboard:**
- Go to Table Editor
- Check `profiles`, `daily_checkins`, `sessions`, `recommendations` tables
- You should see your data

---

## How Sync Works

### Push (Local → Cloud)

1. User creates/updates data in app
2. Repository sets `dirty=true` and `updated_at=now()`
3. On sync, `pushLocalChanges()`:
   - Queries `WHERE dirty=true`
   - Upserts to Supabase
   - Clears `dirty` flag on success

### Pull (Cloud → Local)

1. On sync, `pullRemoteChanges()`:
   - Fetches records `WHERE updated_at >= lastSyncTime`
   - For each remote record:
     - If doesn't exist locally → create it
     - If exists locally → compare `updated_at` timestamps
     - **Last write wins**: Only update if remote is newer
   - Sets `dirty=false` on all pulled records

### Conflict Resolution

**Strategy**: Last Write Wins (LWW)

```typescript
if (remoteUpdatedAt > localUpdatedAt) {
  // Remote is newer, overwrite local
  updateLocal(remoteData);
} else {
  // Local is newer or same, keep local
  // Will be pushed on next sync
}
```

---

## Testing Sync

### Test 1: Push Local Data

```bash
# In app:
1. Dev Menu → Seed Sample Data
2. Dev Menu → Enable Sync
3. Dev Menu → Sync Now
4. Check Supabase Dashboard → Table Editor
   → Should see 14 days of seeded data
```

### Test 2: Pull Remote Data

```bash
# In Supabase Dashboard SQL Editor:
INSERT INTO daily_checkins (user_id, date, energy, drive, mood, sleep_quality)
VALUES (
  '[your-user-id]',
  '2026-01-20',
  5, 5, 5, 5
);

# In app:
1. Dev Menu → Sync Now
2. Navigate to Progress screen
3. Check if 2026-01-20 check-in appears
```

### Test 3: Conflict Resolution

```bash
# 1. Create check-in in app for 2026-01-21, energy=3
# 2. DO NOT sync yet
# 3. In Supabase SQL Editor, insert same date with energy=5
# 4. In app: Sync Now
# 5. Check which value won (should be whichever has later updated_at)
```

---

## Sync Flow Diagram

```
┌─────────────┐         ┌──────────────────┐         ┌─────────────┐
│   LOCAL DB  │         │  SYNC PROVIDER   │         │  SUPABASE   │
│ (WatermelonDB)│        │                  │         │  (Cloud)    │
└──────┬──────┘         └────────┬─────────┘         └──────┬──────┘
       │                         │                          │
       │  User creates check-in  │                          │
       │─────────────────────────>                          │
       │  dirty=true             │                          │
       │  updated_at=now()       │                          │
       │                         │                          │
       │                         │  Sync triggered         │
       │                         │ (manual or auto)        │
       │                         │                          │
       │  Query dirty=true       │                          │
       │<────────────────────────│                          │
       │  Return [record]        │                          │
       │─────────────────────────>                          │
       │                         │  Upsert record          │
       │                         │─────────────────────────>│
       │                         │  Success                │
       │                         │<─────────────────────────│
       │  Clear dirty flag       │                          │
       │<────────────────────────│                          │
       │                         │                          │
       │                         │  Fetch updates since    │
       │                         │  lastSyncTime           │
       │                         │─────────────────────────>│
       │                         │  Return [records]       │
       │                         │<─────────────────────────│
       │                         │                          │
       │                         │  For each record:       │
       │                         │  Compare updated_at     │
       │                         │  Last write wins        │
       │  Update if remote newer│                          │
       │<────────────────────────│                          │
       │  dirty=false            │                          │
       │                         │                          │
       │                         │  Update lastSyncTime    │
       │                         │  (SecureStore)          │
```

---

## Architecture

### Layers

```
┌──────────────────────────────────────────────┐
│              UI Layer (Screens)              │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│           Service Layer (Services)           │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│       Repository Layer (Repositories)        │
│  - ProfileRepository                         │
│  - CheckinRepository                         │
│  - SessionRepository                         │
│  - RecommendationRepository                  │
│                                              │
│  ✅ Sets dirty=true + updated_at on changes │
└────┬─────────────────────────────┬───────────┘
     │                             │
     │                             │
┌────▼─────────────┐     ┌─────────▼──────────┐
│   WatermelonDB   │     │  SupabaseSyncProvider│
│   (Local SQLite) │     │                    │
│                  │     │  ✅ pushLocalChanges│
│  ✅ dirty flag   │     │  ✅ pullRemoteChanges│
│  ✅ updated_at   │     │  ✅ Last write wins│
└──────────────────┘     └─────────┬──────────┘
                                   │
                         ┌─────────▼──────────┐
                         │     Supabase       │
                         │  (PostgreSQL + RLS)│
                         │                    │
                         │  ✅ Row-level sec  │
                         │  ✅ Auto triggers  │
                         └────────────────────┘
```

---

## Files Modified/Created

### Created
- ✅ `/tmp/supabase_schema.sql` - Complete DB schema with triggers
- ✅ `src/data/migrations.ts` - WatermelonDB migration v1→v2
- ✅ `SYNC_SETUP_COMPLETE.md` - This guide

### Modified
- ✅ `src/data/schema.ts` - Added sync columns, version 2
- ✅ `src/data/database.ts` - Added migrations import
- ✅ `src/data/models/Profile.ts` - Added updatedAt, dirty
- ✅ `src/data/models/DailyCheckin.ts` - Added updatedAt, dirty
- ✅ `src/data/models/Session.ts` - Added updatedAt, dirty
- ✅ `src/data/models/Recommendation.ts` - Added updatedAt, dirty
- ✅ `src/data/repositories/ProfileRepository.ts` - Dirty tracking
- ✅ `src/data/repositories/CheckinRepository.ts` - Dirty tracking + updateCheckin()
- ✅ `src/data/repositories/SessionRepository.ts` - Dirty tracking + updateSession()
- ✅ `src/data/repositories/RecommendationRepository.ts` - Dirty tracking
- ✅ `src/sync/SupabaseSyncProvider.ts` - Complete push/pull implementation
- ✅ `src/config/supabase.ts` - Added URL polyfill import
- ✅ `.env` - Added your project URL (anon key pending)
- ✅ `package.json` - Added react-native-url-polyfill dependency

---

## Troubleshooting

### "Supabase is not configured"
**Fix**: Add your anon key to `.env` and restart app with `--clear` flag

### "Failed to sync"
**Possible causes**:
1. Not authenticated → Sign in first
2. RLS policies not applied → Run schema SQL again
3. Wrong API key → Use anon key, not service_role key
4. Network issue → Check internet connection

**Debug**:
```typescript
import { supabase, isSupabaseConfigured } from './src/config/supabase';

console.log('Configured:', isSupabaseConfigured());

const { data: { user } } = await supabase.auth.getUser();
console.log('User:', user?.id);
```

### Data not appearing after sync
1. Check console logs for errors
2. Verify user_id matches in local and cloud
3. Check `updated_at` timestamps
4. Manually verify in Supabase Table Editor

### Migration errors on app restart
**Fix**: If schema migration fails, reset app:
```bash
# iOS
xcrun simctl uninstall booted [bundle-id]

# Android
adb uninstall [package-name]

# Then reinstall
npm start -- --clear
```

---

## Performance Notes

- ✅ Sync only processes dirty records (efficient)
- ✅ Pull only fetches records updated since last sync
- ✅ Indexed on user_id, date, updated_at (fast queries)
- ✅ Batch operations where possible
- ✅ JSI-enabled WatermelonDB for native speed

---

## Security

- ✅ Row Level Security enforces user_id = auth.uid()
- ✅ Users can ONLY access their own data
- ✅ Anon key is safe to expose (RLS protects data)
- ✅ JWT tokens auto-refresh
- ✅ Session persists in AsyncStorage

---

## Next Steps (Optional Enhancements)

1. **Automatic Sync**: Trigger sync on app foreground/background
2. **Sync Conflict UI**: Show user when conflicts occur
3. **Selective Sync**: Allow user to choose what syncs
4. **Sync Status Indicator**: Badge on home screen showing sync state
5. **Offline Queue**: Queue operations when offline, sync when back online
6. **Multi-device Support**: Real-time updates via Supabase Realtime

---

## Status: ✅ READY TO USE

All implementation is complete. Follow the setup instructions above to activate sync.

**Estimated setup time**: 5-10 minutes

For questions, refer to:
- `SUPABASE_QUICK_START.md`
- `SUPABASE_API_SETUP.md`
- `README.md`
