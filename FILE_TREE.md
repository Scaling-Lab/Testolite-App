# Testolite App - Complete File Tree

```
testolite-app/
├── App.tsx                          # Root component with onboarding check
├── index.ts                         # Entry point
├── package.json                     # Dependencies and scripts
├── tsconfig.json                    # TypeScript configuration
├── babel.config.js                  # Babel config with decorators
├── metro.config.js                  # Metro bundler config
├── jest.config.js                   # Jest test configuration
├── jest.setup.js                    # Jest setup file
├── README.md                        # Complete documentation
├── FILE_TREE.md                     # This file
│
├── src/
│   ├── domain/                      # DOMAIN LAYER - Business logic & rules
│   │   ├── types.ts                 # Core domain types (Profile, Checkin, Session, etc.)
│   │   ├── validation.ts            # Score validation (1-5), date formatting
│   │   ├── systemStatus.ts          # System status calculation (ON/WARMING/OFFLINE)
│   │   ├── recommendations.ts       # Recommendation engine with rules
│   │   └── analytics.ts             # Trend generation, weekly summary, correlations
│   │
│   ├── data/                        # DATA LAYER - Database & persistence
│   │   ├── schema.ts                # WatermelonDB schema definition
│   │   ├── database.ts              # Database initialization
│   │   │
│   │   ├── models/                  # WatermelonDB models
│   │   │   ├── Profile.ts           # Profile model
│   │   │   ├── DailyCheckin.ts      # Daily check-in model
│   │   │   ├── Session.ts           # Session model
│   │   │   └── Recommendation.ts    # Recommendation model
│   │   │
│   │   └── repositories/            # Repository pattern for data access
│   │       ├── ProfileRepository.ts      # Profile CRUD operations
│   │       ├── CheckinRepository.ts      # Check-in CRUD + duplicate prevention
│   │       ├── SessionRepository.ts      # Session CRUD
│   │       └── RecommendationRepository.ts  # Recommendation CRUD
│   │
│   ├── services/                    # SERVICE LAYER - Orchestration APIs
│   │   ├── UserService.ts           # User ID, onboarding, profile management
│   │   ├── CheckinService.ts        # Check-in workflow + system status
│   │   ├── SessionService.ts        # Session completion
│   │   ├── RecommendationService.ts # Daily recommendation management
│   │   ├── AnalyticsService.ts      # Trend data, summaries, correlations
│   │   └── DevService.ts            # Seed data, reset database
│   │
│   ├── sync/                        # SYNC LAYER - Future Supabase integration
│   │   └── SyncProvider.ts          # Interface + NoopSyncProvider
│   │
│   ├── features/                    # UI FEATURES - Screens
│   │   ├── onboarding/
│   │   │   └── OnboardingScreen.tsx # Goal selection, reminders toggle
│   │   ├── home/
│   │   │   └── HomeScreen.tsx       # Dashboard with system status, cards
│   │   ├── checkin/
│   │   │   └── CheckinScreen.tsx    # Daily check-in with sliders
│   │   ├── timer/
│   │   │   └── TimerScreen.tsx      # 12-minute countdown timer
│   │   ├── progress/
│   │   │   └── ProgressScreen.tsx   # Trends, weekly summary, correlations
│   │   └── dev/
│   │       └── DevScreen.tsx        # Dev tools, seed data, reset DB
│   │
│   ├── shared/                      # SHARED - Components, theme, utilities
│   │   ├── components/
│   │   │   ├── Screen.tsx           # Screen wrapper with SafeArea
│   │   │   ├── Card.tsx             # Card component
│   │   │   ├── Button.tsx           # Button with variants
│   │   │   ├── Slider.tsx           # Score slider (1-5)
│   │   │   └── LineChart.tsx        # Lightweight custom line chart
│   │   │
│   │   ├── theme/
│   │   │   └── tokens.ts            # Design tokens (colors, spacing, typography)
│   │   │
│   │   └── utils/
│   │       └── timezone.ts          # Device timezone detection
│   │
│   └── navigation/
│       └── AppNavigator.tsx         # React Navigation stack setup
│
└── __tests__/                       # TESTS
    ├── domain/
    │   ├── validation.test.ts       # Score validation tests
    │   ├── recommendations.test.ts  # Recommendation rules tests
    │   └── systemStatus.test.ts     # System status calculation tests
    │
    ├── data/                        # (Future: Repository tests)
    └── services/                    # (Future: Service integration tests)
```

## Key Files by Responsibility

### Entry & Configuration
- `App.tsx` - Root component, onboarding check
- `index.ts` - Expo entry point
- `tsconfig.json` - TypeScript strict mode enabled
- `babel.config.js` - Decorators for WatermelonDB

### Domain Logic (Pure Business Rules)
- `domain/types.ts` - All TypeScript interfaces
- `domain/validation.ts` - Score & date validation
- `domain/systemStatus.ts` - Status calculation algorithm
- `domain/recommendations.ts` - Recommendation rule engine
- `domain/analytics.ts` - Trend & correlation logic

### Data Persistence
- `data/schema.ts` - SQLite table definitions
- `data/database.ts` - WatermelonDB initialization
- `data/models/*` - ORM models with decorators
- `data/repositories/*` - CRUD operations, enforce constraints

### Business Services
- `services/UserService.ts` - SecureStore, onboarding
- `services/CheckinService.ts` - Check-in workflow
- `services/SessionService.ts` - Timer completion
- `services/RecommendationService.ts` - Daily recommendation
- `services/AnalyticsService.ts` - Aggregations
- `services/DevService.ts` - Testing utilities

### UI Screens
- `features/onboarding/OnboardingScreen.tsx` - First-run setup
- `features/home/HomeScreen.tsx` - Main dashboard
- `features/checkin/CheckinScreen.tsx` - Daily metrics entry
- `features/timer/TimerScreen.tsx` - Protocol timer
- `features/progress/ProgressScreen.tsx` - Charts & insights
- `features/dev/DevScreen.tsx` - Developer menu

### Design System
- `shared/theme/tokens.ts` - Colors, spacing, typography
- `shared/components/*` - Reusable UI components

### Navigation
- `navigation/AppNavigator.tsx` - Stack navigation setup

### Tests
- `__tests__/domain/*` - Unit tests for business logic

## Architecture Patterns

### Layered Architecture
```
UI Layer (Features)
    ↓
Service Layer (Orchestration)
    ↓
Repository Layer (Data Access)
    ↓
Domain Layer (Business Rules)
    ↓
Data Layer (WatermelonDB)
```

### Key Design Decisions

1. **No Direct DB Access from UI**: All screens use services
2. **Repository Pattern**: Encapsulates all queries
3. **Domain Validation**: Enforced at lowest level
4. **Type Safety**: Strict TypeScript throughout
5. **Local-First**: No network dependencies
6. **Future-Proof Sync**: Interface ready for Supabase

## Lines of Code by Layer

- Domain: ~400 LOC (pure logic)
- Data: ~600 LOC (models + repos)
- Services: ~400 LOC (orchestration)
- UI: ~1200 LOC (screens + components)
- Tests: ~200 LOC
- **Total: ~2800 LOC**

## Dependencies

### Core
- React Native 0.81.5
- Expo 54.0.31
- TypeScript 5.9.2

### Database
- @nozbe/watermelondb 0.28.0

### Navigation
- @react-navigation/native 7.1.28
- @react-navigation/native-stack 7.10.1

### Utilities
- date-fns 4.1.0
- expo-secure-store 15.0.8
- @react-native-community/slider 5.1.2

### Dev/Testing
- jest-expo 54.0.16
- @babel/plugin-proposal-decorators 7.28.6
