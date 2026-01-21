# Supabase Quick Reference Card

## 🚀 Setup in 30 Seconds

```bash
1. Open Supabase Dashboard → SQL Editor
2. Copy/paste: combined_migration.sql
3. Click: Run
4. Done! ✅
```

---

## 📋 Tables at a Glance

| Table | Purpose | Key Constraint |
|-------|---------|----------------|
| **profiles** | User settings | 1 per user |
| **daily_checkins** | Daily metrics | 1 per user/day, scores 1-5 |
| **sessions** | Protocol logs | Duration >= 0 |
| **recommendations** | Daily levers | 1 per user/day |

---

## 🔐 Security (RLS)

**All tables**: Users can ONLY access their own data

```sql
-- Pattern for all tables
WHERE auth.uid() = user_id
```

✅ No cross-user access possible

---

## 🔍 Common Queries

### Recent Check-ins
```sql
SELECT * FROM daily_checkins
WHERE user_id = auth.uid()
ORDER BY date DESC
LIMIT 7;
```

### Today's Recommendation
```sql
SELECT * FROM recommendations
WHERE user_id = auth.uid()
  AND date = CURRENT_DATE;
```

### Last Session
```sql
SELECT * FROM sessions
WHERE user_id = auth.uid()
ORDER BY started_at DESC
LIMIT 1;
```

---

## 📊 Verification Commands

### Check Setup
```sql
-- Run verify_setup.sql to check all
-- Or individual checks:

-- Tables exist?
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');
-- Expected: 4

-- RLS enabled?
SELECT COUNT(*) FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = true;
-- Expected: 4

-- Policies exist?
SELECT COUNT(*) FROM pg_policies;
-- Expected: 16
```

---

## 🧪 Test RLS Works

```sql
-- This should FAIL (good!):
INSERT INTO profiles (user_id, timezone, goal_primary)
VALUES (gen_random_uuid(), 'UTC', 'energy');
-- Error: "new row violates row-level security policy"

-- This means RLS is working ✅
```

---

## 🛠 Troubleshooting

| Issue | Solution |
|-------|----------|
| Can't see tables | Refresh page, check Table Editor |
| Migration fails | Run files in order: 001, 002, 003, 004 |
| Permission denied | ✅ This is correct! RLS is working |
| Duplicate tables | Use `combined_migration.sql` (has IF NOT EXISTS) |

---

## 📁 Files You Need

**Setup**: `combined_migration.sql` (copy to SQL Editor)
**Verify**: `verify_setup.sql` (run after setup)
**Docs**: `SETUP_GUIDE.md` (5-minute guide)

---

## 🔗 Next Steps for App

1. `npm install @supabase/supabase-js`
2. Add to `.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJh...
   ```
3. Implement `SupabaseSyncProvider`
4. Test sync!

---

## 📈 Stats

- **Tables**: 4
- **Columns**: 30
- **Indexes**: 11
- **Policies**: 16
- **Setup Time**: 2 min
- **Storage/User/Year**: ~331 KB

---

## 🆘 Help

- **Setup**: See `SETUP_GUIDE.md`
- **Schema**: See `SCHEMA.md`
- **Full Docs**: See `README.md`
- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)

---

**TL;DR**: Copy `combined_migration.sql` → Paste in SQL Editor → Run → Done ✅
