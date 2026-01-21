# Supabase API Integration - Setup Complete

## ✅ What Was Implemented

The Supabase API has been fully integrated into the Testolite Performance Tracker app. Here's what was built:

---

## 📦 New Files Created

### Configuration
1. **`.env.example`** - Environment variables template
2. **`src/config/supabase.ts`** - Supabase client configuration with TypeScript types

### Sync Layer
3. **`src/sync/SupabaseSyncProvider.ts`** - Full sync provider implementation with:
   - Enable/disable sync
   - Push local changes to cloud
   - Pull remote changes from cloud
   - Real-time subscriptions
   - Last sync timestamp tracking

### Authentication
4. **`src/services/AuthService.ts`** - Complete auth service with:
   - Sign up with email/password
   - Sign in with email/password
   - Sign out
   - Get current user
   - Password reset
   - Auth state changes listener

### Supabase Repositories
5. **`src/data/repositories/SupabaseProfileRepository.ts`** - Cloud profile operations
6. **`src/data/repositories/SupabaseCheckinRepository.ts`** - Cloud check-in sync
7. **`src/data/repositories/SupabaseSessionRepository.ts`** - Cloud session sync
8. **`src/data/repositories/SupabaseRecommendationRepository.ts`** - Cloud recommendation sync

### UI Updates
9. **`src/features/dev/DevScreen.tsx`** - Updated with:
   - Supabase sync toggle
   - Sync status display
   - Manual sync button
   - Last sync timestamp
   - Configuration check

---

## 🚀 How to Use

### Step 1: Set Up Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project or use existing one
3. Run the database migrations (see `supabase/` folder)
4. Get your API credentials from **Project Settings → API**

### Step 2: Configure Environment

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Supabase credentials:
   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key-here
   EXPO_PUBLIC_ENABLE_SUPABASE_SYNC=true
   ```

### Step 3: Restart App

```bash
npm start -- --clear
```

The app will now detect Supabase is configured.

### Step 4: Enable Sync in App

1. Open the app
2. Navigate to **Dev Menu** (⚙ icon on Home screen)
3. Scroll to **Supabase Sync** section
4. Toggle **"Enable Sync"** to ON
5. Tap **"Sync Now"** to test

---

## 🔐 Authentication Flow

### Sign Up New User

```typescript
import { AuthService } from './src/services/AuthService';

const authService = new AuthService();

const { user, error } = await authService.signUpWithEmail(
  'user@example.com',
  'securePassword123'
);

if (user) {
  console.log('User created:', user.id);
}
```

### Sign In Existing User

```typescript
const { user, error } = await authService.signInWithEmail(
  'user@example.com',
  'securePassword123'
);

if (user) {
  console.log('Signed in:', user.id);
}
```

### Listen for Auth State Changes

```typescript
const unsubscribe = authService.onAuthStateChange((user) => {
  if (user) {
    console.log('User signed in:', user.id);
    // Enable sync, load user data, etc.
  } else {
    console.log('User signed out');
    // Disable sync, clear data, etc.
  }
});

// Clean up when component unmounts
return () => unsubscribe();
```

---

## 🔄 Sync Functionality

### How Sync Works

1. **Local-First**: All data is stored locally first in WatermelonDB
2. **Background Sync**: When enabled, data syncs to Supabase in background
3. **Bidirectional**: Pushes local changes AND pulls remote changes
4. **Real-Time**: Subscriptions update local data when remote changes occur

### Enable/Disable Sync

```typescript
import { getSupabaseSyncProvider } from './src/sync/SupabaseSyncProvider';

const syncProvider = getSupabaseSyncProvider();

// Enable sync
await syncProvider.enable();

// Disable sync
await syncProvider.disable();

// Check if enabled
if (syncProvider.isEnabled()) {
  console.log('Sync is active');
}
```

### Manual Sync

```typescript
// Trigger manual sync
await syncProvider.sync();

// Get last sync time
const lastSync = await syncProvider.getLastSyncTime();
console.log('Last synced:', lastSync);
```

---

## 📊 Repository Usage

### Sync Check-ins to Cloud

```typescript
import { SupabaseCheckinRepository } from './src/data/repositories/SupabaseCheckinRepository';
import { AuthService } from './src/services/AuthService';

const authService = new AuthService();
const supabaseCheckinRepo = new SupabaseCheckinRepository();

// Get current user
const user = await authService.getCurrentUser();
if (!user) throw new Error('Not authenticated');

// Create check-in in cloud
const checkin = await supabaseCheckinRepo.createCheckin(user.id, {
  date: '2026-01-19',
  energy: 4,
  drive: 5,
  mood: 4,
  sleepQuality: 3,
  sessionCompleted: true,
  note: 'Feeling great!',
});

console.log('Synced check-in:', checkin.id);
```

### Sync Local Data to Cloud

```typescript
// Get local check-ins from WatermelonDB
const localCheckins = await checkinRepository.getRecentCheckins(30);

// Sync to Supabase
await supabaseCheckinRepo.syncFromLocal(user.id, localCheckins);
```

---

## 🎛 Dev Menu Features

The Dev Menu now includes Supabase sync controls:

### Configuration Status
- Shows if Supabase is configured
- If not configured, shows instructions

### Sync Toggle
- Enable/disable sync with a switch
- Persists setting in SecureStore

### Last Sync Time
- Displays when data was last synced
- Updates after manual sync

### Manual Sync Button
- Trigger immediate sync
- Shows success/error alerts

---

## 🏗 Architecture

### Sync Flow

```
User Action (e.g., Submit Check-in)
    ↓
Local Repository (WatermelonDB)
    ↓
Service Layer
    ↓
Supabase Repository (if sync enabled)
    ↓
Supabase Cloud Database
```

### Data Flow

```
LOCAL (WatermelonDB) ←→ SYNC PROVIDER ←→ CLOUD (Supabase)
    ↑                                           ↑
    └──── Real-time subscriptions ──────────────┘
```

---

## 🔒 Security

### Row Level Security (RLS)
All Supabase tables have RLS enabled. Users can ONLY access their own data.

### Authentication
- JWT tokens stored securely in AsyncStorage
- Auto-refresh tokens
- Session persistence across app restarts

### Data Isolation
```sql
-- Example policy (applied to all tables)
CREATE POLICY "Users can only access their own data"
  ON daily_checkins
  FOR SELECT
  USING (auth.uid() = user_id);
```

---

## 📱 UI Indicators (Planned)

Future enhancements to show sync status in UI:

### Home Screen
- Sync status badge (synced, syncing, offline)
- Last sync time in footer

### Check-in Screen
- Cloud icon when synced
- Warning when offline

### Settings Screen
- Sync preferences
- Data usage statistics

---

## 🧪 Testing

### Test Sync Without Database

1. Set up `.env` with Supabase credentials
2. Open app → Dev Menu
3. Enable Supabase Sync
4. Tap "Sync Now"
5. Check console logs for sync activity

### Test with Real Data

1. Seed sample data (Dev Menu → Seed Sample Data)
2. Enable sync
3. Tap "Sync Now"
4. Check Supabase dashboard to verify data appears

### Test Authentication

```typescript
// In your app
import { AuthService } from './src/services/AuthService';

const authService = new AuthService();

// Sign up
const { user, error } = await authService.signUpWithEmail(
  'test@example.com',
  'testPassword123'
);

if (user) {
  console.log('Signed up successfully:', user.id);

  // Now test sync
  const syncProvider = getSupabaseSyncProvider();
  await syncProvider.enable();
  await syncProvider.sync();
}
```

---

## 🐛 Troubleshooting

### "Supabase is not configured"

**Problem**: `.env` file not set up or missing variables

**Solution**:
1. Copy `.env.example` to `.env`
2. Add your Supabase URL and anon key
3. Restart app with `npm start -- --clear`

### "Failed to sync"

**Problem**: User not authenticated or RLS blocking access

**Solution**:
1. Check user is signed in: `await authService.getCurrentUser()`
2. Verify RLS policies in Supabase dashboard
3. Check network connection

### "Sync toggle not working"

**Problem**: Supabase client not initialized

**Solution**:
1. Verify `.env` has correct credentials
2. Check `isSupabaseConfigured()` returns `true`
3. Restart app

### Data Not Syncing

**Problem**: Sync provider not enabled or network issues

**Solution**:
1. Check sync is enabled in Dev Menu
2. Tap "Sync Now" to trigger manual sync
3. Check console logs for errors
4. Verify Supabase project is active

---

## 📚 API Reference

### SupabaseSyncProvider

```typescript
class SupabaseSyncProvider {
  // Initialize sync (check config, set up subscriptions)
  async initialize(): Promise<void>

  // Perform bidirectional sync
  async sync(): Promise<void>

  // Check if sync is enabled
  isEnabled(): boolean

  // Enable sync
  async enable(): Promise<void>

  // Disable sync
  async disable(): Promise<void>

  // Get last sync timestamp
  async getLastSyncTime(): Promise<Date | null>
}
```

### AuthService

```typescript
class AuthService {
  // Sign up with email/password
  async signUpWithEmail(email: string, password: string): Promise<{user, error}>

  // Sign in with email/password
  async signInWithEmail(email: string, password: string): Promise<{user, error}>

  // Sign out
  async signOut(): Promise<{error}>

  // Get current user
  async getCurrentUser(): Promise<User | null>

  // Get current session
  async getSession(): Promise<Session | null>

  // Listen for auth state changes
  onAuthStateChange(callback: (user: User | null) => void): () => void

  // Reset password
  async resetPassword(email: string): Promise<{error}>

  // Update password
  async updatePassword(newPassword: string): Promise<{error}>
}
```

---

## 🎯 Next Steps

### Immediate (Required for Sync)
1. ✅ Set up Supabase project
2. ✅ Run database migrations
3. ✅ Configure `.env` file
4. ✅ Enable sync in Dev Menu

### Short-Term (Enhancements)
1. Add sign-in/sign-up screens to onboarding
2. Add sync status indicators to UI
3. Implement conflict resolution for offline edits
4. Add sync logs/history view

### Long-Term (Features)
1. Multi-device sync
2. Sync preferences per table
3. Selective sync (only specific date ranges)
4. Export data as JSON/CSV
5. Share progress with friends

---

## 📖 Documentation Files

- **Database Setup**: `supabase/SETUP_GUIDE.md`
- **Database Schema**: `supabase/SCHEMA.md`
- **Main README**: `README.md`
- **Quick Start**: `QUICKSTART.md`
- **This File**: `SUPABASE_API_SETUP.md`

---

## ✅ Checklist

Before using Supabase sync:

- [ ] Supabase project created
- [ ] Database migrations run
- [ ] `.env` file configured with credentials
- [ ] App restarted with `npm start -- --clear`
- [ ] Sync enabled in Dev Menu
- [ ] Manual sync tested successfully
- [ ] User authenticated (if using auth)

---

## 🎉 Summary

**Status**: ✅ Supabase API fully integrated

**Features**:
- ✅ Client configuration with TypeScript types
- ✅ Sync provider with enable/disable
- ✅ Authentication service (sign up, sign in, sign out)
- ✅ 4 repository adapters (profile, checkins, sessions, recommendations)
- ✅ Dev Menu UI with sync controls
- ✅ Real-time subscriptions ready
- ✅ Secure storage of sync preferences

**Next**: Configure your `.env` file and enable sync!

---

For questions or issues, see the main `README.md` or `supabase/README.md`.
