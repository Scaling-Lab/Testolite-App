# Testolite Performance Tracker - Quick Start Guide

## 🚀 Installation (60 seconds)

```bash
cd testolite-app
npm install --legacy-peer-deps
npm start
```

Then press:
- `i` for iOS Simulator
- `a` for Android Emulator

## 📱 First Run

1. **Onboarding Screen** appears
   - Select your primary goal (Energy, Drive, Body, Confidence, Performance)
   - Toggle reminders on/off
   - Tap "Begin Protocol"

2. **Home Dashboard** loads
   - System Status: OFFLINE (no data yet)
   - Today's Check-in card
   - 12-Minute Timer card

## 🧪 Quick Test with Sample Data

### Option 1: Use Dev Menu (Recommended)
```
1. Tap ⚙ icon (top right on Home screen)
2. Tap "Seed Sample Data"
3. Go back to Home
4. Pull to refresh
```

You'll now see:
- System Status: ON or WARMING
- 14 days of realistic metrics
- Recommendations based on the seeded data
- Progress charts with trends

### Option 2: Manual Testing
```
1. Tap "Start Check-in" on Home
2. Slide Energy, Drive, Mood, Sleep (1-5)
3. Toggle "Completed session today?"
4. Tap "Submit Check-in"
5. Back to Home
6. Tap "Start Session" under 12-Minute Timer
7. Click "Start" → wait or click "Complete"
```

## 📊 Key Features to Test

### Daily Check-in
- **One per day**: Try submitting twice → error message
- **Score validation**: All sliders 1-5 only
- **Session toggle**: Affects recommendations

### 12-Minute Timer
- **Start/Pause/Resume**: All work correctly
- **Complete**: Logs session to database
- **Auto-complete**: Completes at 00:00

### System Status
- **OFFLINE**: < 3 check-ins in last 7 days
- **WARMING**: 3-4 check-ins
- **ON**: 5+ check-ins with avg score ≥ 3

### Recommendations (Daily)
Generated after each check-in based on rules:
1. **Sleep Lever**: Low sleep 2 of last 3 days
2. **Consistency Lever**: No session in last 2 days
3. **Recovery Lever**: Low energy + mood 2 of last 3 days
4. **Maintain**: All metrics good

### Progress Screen
- Toggle 7/30/90 day views
- View Energy, Drive, Sleep Quality trends
- Weekly summary with best/worst days
- Correlation analysis (sleep → energy)

## 🧩 Testing Specific Scenarios

### Test Sleep Lever Recommendation
```bash
# Seed data, then submit 2 check-ins with sleep ≤ 2
Day 1: Energy 4, Drive 4, Mood 4, Sleep 2
Day 2: Energy 3, Drive 4, Mood 4, Sleep 1
→ Next recommendation: "Sleep Lever"
```

### Test Consistency Lever
```bash
# Submit 2 check-ins without session toggle
Day 1: All metrics 4, Session completed: OFF
Day 2: All metrics 4, Session completed: OFF
→ Recommendation: "Consistency Lever"
```

### Test System Status = ON
```bash
# Use Dev Menu to seed 14 days → auto ON
# Or manually submit 5+ check-ins with avg scores ≥ 3
```

## 🛠 Dev Menu Features

Access via ⚙ icon on Home screen:

### Seed Sample Data
- Creates 14 days of realistic check-ins
- 70% session completion rate
- Varied scores with realistic patterns
- Low sleep sometimes → lower energy next day

### Reset Database
- **Warning**: Deletes ALL data
- Clears check-ins, sessions, recommendations
- Profile persists (onboarding complete flag)
- Use to start fresh testing

### Feature Flags
- View Supabase Sync status (disabled by default)
- Shows app version and build info

## 🧪 Run Tests

```bash
npm test
```

Tests cover:
- ✅ Score validation (1-5 only)
- ✅ One check-in per date enforcement
- ✅ Recommendation rule logic
- ✅ System status calculation

## 📁 Project Structure (TL;DR)

```
src/
├── domain/         # Business logic (types, validation, rules)
├── data/           # Database (WatermelonDB models, repos)
├── services/       # API layer used by UI
├── features/       # Screens (onboarding, home, checkin, etc.)
├── shared/         # UI components + theme
└── navigation/     # React Navigation setup
```

## 🎨 Design Tokens

- **Primary Accent**: `#DC2626` (Red)
- **Background**: `#0A0A0A` (Dark)
- **Text**: `#FFFFFF` / `#A1A1A1`
- **Spacing**: 4, 8, 16, 24, 32, 48
- **Typography**: 12-32px, system font

## 🔐 Data Storage

- **WatermelonDB**: Local SQLite (all metrics)
- **SecureStore**: User ID, onboarding flag
- **No Cloud**: 100% local until Supabase enabled

## ✅ Acceptance Criteria Checklist

- [x] Fresh install → onboarding → home
- [x] Submit check-in → saves and prevents duplicate
- [x] Complete timer → session saved
- [x] Progress screen shows trends
- [x] Recommendation appears daily
- [x] Dev menu seeds 14 days
- [x] Dev menu resets DB
- [x] Runs on iOS/Android with Expo

## 🐛 Troubleshooting

### "Module not found" errors
```bash
npm install --legacy-peer-deps
expo start --clear
```

### Database errors
```bash
# Use Dev Menu → Reset Database
# Or reinstall app
```

### Simulator not opening
```bash
# iOS
open -a Simulator

# Android
emulator -list-avds
emulator -avd Pixel_5_API_33
```

## 📞 Common Questions

**Q: Where is data stored?**
A: SQLite database on device via WatermelonDB. Check `src/data/database.ts`

**Q: How do I add Supabase sync?**
A: See README.md "Future: Supabase Integration" section

**Q: Can I export data?**
A: Not yet. Future feature. Data is in SQLite accessible via repos.

**Q: How do recommendations work?**
A: Rule-based engine in `src/domain/recommendations.ts`. Deterministic, no ML.

**Q: Why --legacy-peer-deps?**
A: React 19 + WatermelonDB peer dependency conflicts. Safe to use.

## 🎯 Next Steps

1. **Run the app**: `npm start` → `i` for iOS
2. **Seed data**: Use Dev Menu
3. **Explore screens**: Home, Check-in, Timer, Progress
4. **Test recommendations**: Submit varied check-ins
5. **Check Progress**: View trends and insights
6. **Read README.md**: Full documentation

---

**Built in one generation pass | Local-first | Zero dependencies on external services**
