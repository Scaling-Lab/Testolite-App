# Supabase API - Quick Start (5 Minutes)

## 🚀 Get Sync Working in 5 Steps

### Step 1: Run Database Migrations (2 min)

```bash
# In Supabase Dashboard → SQL Editor
# Copy and paste: supabase/combined_migration.sql
# Click "Run"
```

✅ Creates 4 tables with RLS

---

### Step 2: Get API Credentials (1 min)

```bash
# In Supabase Dashboard:
# Project Settings → API
# Copy:
#   - Project URL
#   - anon public key
```

---

### Step 3: Configure App (1 min)

```bash
# Create .env file
cp .env.example .env

# Edit .env and add your credentials:
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

---

### Step 4: Restart App (30 sec)

```bash
npm start -- --clear
# Press 'i' for iOS or 'a' for Android
```

---

### Step 5: Enable Sync (30 sec)

```
1. Open app
2. Tap ⚙ (Dev Menu)
3. Toggle "Enable Sync" → ON
4. Tap "Sync Now"
5. See "Success" message ✅
```

---

## ✅ Verification

### Check It Worked

1. **In App**: See "Last synced: [timestamp]" in Dev Menu
2. **In Supabase**: Go to Table Editor → See your data

---

## 🧪 Test Sync

```bash
# In app:
1. Dev Menu → Seed Sample Data
2. Dev Menu → Enable Sync
3. Dev Menu → Sync Now
4. Check Supabase dashboard for data
```

---

## 🔐 Add Authentication (Optional)

```typescript
import { AuthService } from './src/services/AuthService';

const authService = new AuthService();

// Sign up
await authService.signUpWithEmail('me@example.com', 'password123');

// Sign in
await authService.signInWithEmail('me@example.com', 'password123');
```

---

## 📝 Files to Check

| File | Purpose |
|------|---------|
| `.env` | Your Supabase credentials |
| `supabase/combined_migration.sql` | Database setup |
| `SUPABASE_API_SETUP.md` | Full documentation |

---

## 🐛 Common Issues

**"Supabase not configured"**
→ Check `.env` file exists and has correct values

**"Failed to sync"**
→ Check internet connection and Supabase project is active

**Data not appearing in Supabase**
→ Enable sync in Dev Menu and tap "Sync Now"

---

## 📞 Next Steps

✅ **Done!** Sync is working

**Optional**:
- Add sign-in screen to onboarding
- Show sync status in UI
- Enable real-time updates

---

**Total Time**: ~5 minutes
**Status**: Fully functional
**What's synced**: Check-ins, sessions, recommendations, profile

For detailed docs, see `SUPABASE_API_SETUP.md`
