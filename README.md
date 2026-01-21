# Testolite Performance Tracker

A local-first React Native mobile app for tracking daily performance metrics, running protocol sessions, and receiving personalized recommendations.

## Features

- **Daily Check-ins**: Log Energy, Drive, Mood, and Sleep Quality (1-5 scale) in 20 seconds
- **12-Minute Protocol Timer**: Track and complete protocol sessions with pause/resume
- **System Status**: Visual indicator (ON/WARMING/OFFLINE) based on consistency and performance
- **Smart Recommendations**: Rule-based daily actionable levers based on your data
- **Progress Tracking**: 7/30/90-day trends and weekly summaries
- **Pattern Analysis**: Correlation insights between sleep and energy
- **Local-First**: All data stored locally in SQLite via WatermelonDB
- **Offline-First**: No internet required, works 100% offline

## Tech Stack

- **React Native** + **Expo** (TypeScript)
- **WatermelonDB** (Local SQLite database)
- **Supabase** (Optional cloud sync & auth)
- **React Navigation** (Navigation)
- **date-fns** (Date utilities)
- **Expo SecureStore** (Secure local storage)

## Project Structure

```
testolite-app/
├── src/
│   ├── domain/              # Domain logic (types, validation, rules)
│   │   ├── types.ts
│   │   ├── validation.ts
│   │   ├── systemStatus.ts
│   │   ├── recommendations.ts
│   │   └── analytics.ts
│   ├── data/                # Data layer (DB, models, repos)
│   │   ├── schema.ts
│   │   ├── database.ts
│   │   ├── models/
│   │   │   ├── Profile.ts
│   │   │   ├── DailyCheckin.ts
│   │   │   ├── Session.ts
│   │   │   └── Recommendation.ts
│   │   └── repositories/
│   │       ├── ProfileRepository.ts
│   │       ├── CheckinRepository.ts
│   │       ├── SessionRepository.ts
│   │       └── RecommendationRepository.ts
│   ├── services/            # Service layer (orchestration)
│   │   ├── UserService.ts
│   │   ├── CheckinService.ts
│   │   ├── SessionService.ts
│   │   ├── RecommendationService.ts
│   │   ├── AnalyticsService.ts
│   │   └── DevService.ts
│   ├── sync/                # Sync providers (Supabase future)
│   │   └── SyncProvider.ts
│   ├── features/            # UI screens
│   │   ├── onboarding/
│   │   ├── home/
│   │   ├── checkin/
│   │   ├── timer/
│   │   ├── progress/
│   │   └── dev/
│   ├── shared/              # Shared components & theme
│   │   ├── components/
│   │   ├── theme/
│   │   └── utils/
│   └── navigation/
│       └── AppNavigator.tsx
├── __tests__/               # Unit tests
│   ├── domain/
│   ├── data/
│   └── services/
├── App.tsx                  # Root component
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

### Prerequisites

- Node.js 18+ and npm
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (macOS) or Android Emulator

### Setup

```bash
# Navigate to project directory
cd testolite-app

# Install dependencies
npm install --legacy-peer-deps

# Start Expo development server
npm start
```

### Run on iOS

```bash
npm run ios
```

### Run on Android

```bash
npm run android
```

## Usage

### First Launch

1. App opens to **Onboarding** screen
2. Choose your primary goal (Energy, Drive, Body, Confidence, or Performance)
3. Enable/disable daily reminders
4. Tap "Begin Protocol"

### Daily Workflow

1. **Home Dashboard**: View system status, today's check-in, and recommendations
2. **Daily Check-in**: Tap "Start Check-in" to log your metrics (20 seconds)
   - Slide Energy, Drive, Mood, Sleep Quality (1-5)
   - Toggle "Completed session today?"
   - Add optional note
3. **12-Minute Timer**: Start protocol session
   - Pause/Resume as needed
   - Complete to log session
4. **Progress**: View trends and patterns
   - Toggle between 7/30/90-day views
   - See weekly summary and correlations

### Dev Tools

Access via the ⚙ icon on Home screen:

- **Seed Sample Data**: Creates 14 days of realistic test data
- **Reset Database**: Clears all data (check-ins, sessions, recommendations)
- **Supabase Sync**: Enable/disable cloud sync, view sync status, trigger manual sync

### Seeding Data for Testing

```bash
# Option 1: Use Dev Menu in app
1. Open app
2. Tap ⚙ (settings icon) on Home screen
3. Tap "Seed Sample Data"

# Option 2: Programmatically
import { DevService } from './src/services/DevService';
const devService = new DevService();
await devService.seedData();
```

## Domain Logic

### System Status Algorithm

```typescript
// ON: 5+ check-ins in last 7 days AND average score >= 3
// WARMING: 3-4 check-ins OR average score 2-3
// OFFLINE: < 3 check-ins OR average score < 2
```

### Recommendation Rules (Priority Order)

1. **Sleep Lever**: Sleep quality ≤2 for 2 of last 3 days
2. **Consistency Lever**: No session completed in last 2 days
3. **Recovery Lever**: Energy ≤2 AND Mood ≤2 for 2 of last 3 days
4. **Maintain**: Default when all metrics are good

### Validation Rules

- **Scores**: Must be integers 1-5 (enforced at domain level)
- **One Check-in Per Day**: Enforced at repository level
- **Date Format**: YYYY-MM-DD (ISO format)

## Database Schema

### Tables

**profiles**
- id, created_at, timezone, goal_primary, reminders_enabled

**daily_checkins**
- id, date (indexed), energy, drive, mood, sleep_quality, session_completed, note, created_at

**sessions**
- id, started_at (indexed), duration_seconds, completed

**recommendations**
- id, date (indexed), type, title, body, status, created_at

## Testing

### Run Tests

```bash
npm test
```

### Test Coverage

- ✅ Domain validation (scores 1-5, date formats)
- ✅ Recommendation engine rules
- ✅ System status calculation
- ✅ One check-in per date enforcement

## Supabase Cloud Sync (Optional)

### ✅ Fully Implemented

The app now includes complete Supabase integration for cloud sync and authentication!

### Quick Setup (5 Minutes)

1. **Run database migrations** (in Supabase Dashboard):
   ```sql
   -- Copy/paste: supabase/combined_migration.sql
   ```

2. **Get API credentials** from Supabase Dashboard → Project Settings → API

3. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase URL and anon key
   ```

4. **Restart app**:
   ```bash
   npm start -- --clear
   ```

5. **Enable sync** in Dev Menu (⚙ icon):
   - Toggle "Enable Sync" → ON
   - Tap "Sync Now"

### Features

- ✅ **Bidirectional Sync**: Local ↔ Cloud
- ✅ **Authentication**: Sign up, sign in, password reset
- ✅ **Real-time Updates**: Live data subscriptions
- ✅ **Row Level Security**: User data isolation
- ✅ **Dev Menu Controls**: Enable/disable, manual sync, status

### Documentation

- **Quick Start**: See `SUPABASE_QUICK_START.md`
- **Full Guide**: See `SUPABASE_API_SETUP.md`
- **Database Setup**: See `supabase/SETUP_GUIDE.md`
- **Schema Details**: See `supabase/SCHEMA.md`

### Architecture

```
Local (WatermelonDB) ←→ Sync Provider ←→ Cloud (Supabase)
    ↓                                           ↓
  Offline-first                         Real-time sync
  Always works                         Multi-device support
```

## Design System

### Colors

- Background: `#0A0A0A` (primary), `#151515` (secondary)
- Text: `#FFFFFF` (primary), `#A1A1A1` (secondary)
- Accent: `#DC2626` (Testolite Red)
- Status: Green (ON), Amber (WARMING), Gray (OFFLINE)

### Typography

- Hero: 32px bold
- H1: 28px bold
- H2: 24px semibold
- Body: 16px regular
- Small: 14px regular
- Caption: 12px regular

### Spacing

- xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48

## Troubleshooting

### Database Issues

```bash
# Reset database via Dev Menu
1. Open app
2. Navigate to Dev Menu
3. Tap "Reset Database"

# Or reinstall app
expo start --clear
```

### Build Errors

```bash
# Clear cache and reinstall
rm -rf node_modules
npm install --legacy-peer-deps
expo start --clear
```

### iOS Simulator Not Opening

```bash
# Make sure Xcode is installed
xcode-select --install

# Open simulator manually
open -a Simulator
```

### Android Emulator Issues

```bash
# List devices
emulator -list-avds

# Start specific AVD
emulator -avd Pixel_5_API_33
```

## Performance Notes

- WatermelonDB uses JSI for native performance
- All queries are indexed on date fields
- Charts use lightweight custom implementation
- No unnecessary re-renders (React.memo where needed)

## Privacy & Data

- **100% Local**: All data stored on device
- **No Analytics**: No tracking or telemetry
- **No Cloud**: No remote servers (until Supabase enabled)
- **Secure Storage**: User ID stored in Expo SecureStore

## License

Private/Proprietary - Testolite Performance Tracker

## Support

For issues or questions, contact the development team.

---

**Built with React Native + Expo | Local-First Architecture | Premium Performance Tracking**
