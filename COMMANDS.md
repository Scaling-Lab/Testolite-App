# Testolite App - Command Reference

## 🚀 Essential Commands

### Install & Start
```bash
# Install dependencies
npm install --legacy-peer-deps

# Start development server
npm start

# Start and open iOS simulator
npm run ios

# Start and open Android emulator
npm run android

# Clear cache and restart
npm start -- --clear
```

### Testing
```bash
# Run all tests
npm test

# Run tests in watch mode
npm test:watch

# Run specific test file
npm test validation.test.ts
```

### TypeScript
```bash
# Type check (no output = success)
npx tsc --noEmit

# Type check with errors
npx tsc --noEmit 2>&1 | less
```

### Code Quality
```bash
# Count source files
find src -type f \( -name "*.ts" -o -name "*.tsx" \) | wc -l

# Count test files
find __tests__ -type f -name "*.test.ts" | wc -l

# List all screens
ls src/features/*/
```

---

## 🧪 Development Workflow

### Fresh Start
```bash
cd testolite-app
npm install --legacy-peer-deps
npm start
# Press 'i' for iOS or 'a' for Android
```

### After Making Changes
```bash
# TypeScript check
npx tsc --noEmit

# Run tests
npm test

# Restart with cache clear
npm start -- --clear
```

### Testing with Sample Data
```bash
# Option 1: In app
1. Open app
2. Tap ⚙ (gear icon) on Home screen
3. Tap "Seed Sample Data"
4. Go back and pull to refresh

# Option 2: Reset and reseed
1. Dev Menu → Reset Database
2. Dev Menu → Seed Sample Data
```

---

## 📱 Platform-Specific

### iOS Simulator
```bash
# List available simulators
xcrun simctl list devices

# Open Simulator app
open -a Simulator

# Boot specific device
xcrun simctl boot "iPhone 15 Pro"

# Run app in specific simulator
npx expo start --ios --device "iPhone 15 Pro"
```

### Android Emulator
```bash
# List available AVDs
emulator -list-avds

# Start specific AVD
emulator -avd Pixel_5_API_33

# Start AVD in background
emulator -avd Pixel_5_API_33 &

# Run app in emulator
npx expo start --android
```

---

## 🔧 Troubleshooting

### Clear Everything
```bash
# Nuclear option - start fresh
rm -rf node_modules
rm -rf .expo
rm package-lock.json
npm install --legacy-peer-deps
npm start -- --clear
```

### Fix Dependencies
```bash
# Reinstall with legacy peer deps
npm install --legacy-peer-deps

# Audit and fix (careful!)
npm audit fix --legacy-peer-deps
```

### Database Issues
```bash
# Reset via app
1. Open app
2. Navigate to Dev Menu
3. Tap "Reset Database"

# Or reinstall app
expo start --clear
# Then uninstall and reinstall on device
```

### Metro Bundler Issues
```bash
# Clear Metro cache
npx expo start --clear

# Reset Metro bundler
watchman watch-del-all
rm -rf /tmp/metro-*
npm start -- --reset-cache
```

---

## 🏗 Build Commands

### Development Build
```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for iOS
eas build --platform ios --profile development

# Build for Android
eas build --platform android --profile development
```

### Production Build
```bash
# iOS App Store
eas build --platform ios --profile production

# Android Play Store
eas build --platform android --profile production

# Both platforms
eas build --platform all --profile production
```

### Local Builds (Advanced)
```bash
# iOS (requires macOS + Xcode)
expo prebuild
cd ios
pod install
xcodebuild -workspace testoliteapp.xcworkspace -scheme testoliteapp

# Android (requires Android Studio)
expo prebuild
cd android
./gradlew assembleRelease
```

---

## 🧹 Maintenance

### Update Dependencies
```bash
# Check for updates
npx expo-doctor

# Update Expo SDK
npx expo install expo@latest

# Update all dependencies (careful!)
npx expo install --fix
```

### Check Bundle Size
```bash
# Analyze bundle
npx expo export

# Check output size
du -sh dist/
```

---

## 📊 Useful Inspection Commands

### Database (via Dev Menu preferred)
```bash
# The app manages DB through WatermelonDB
# Use Dev Menu for all DB operations:
# - Seed Sample Data
# - Reset Database

# Future: Add export command in DevService
```

### View Logs
```bash
# Expo logs
npx expo start

# iOS logs
xcrun simctl spawn booted log stream --level debug

# Android logs
adb logcat

# Filter React Native logs
adb logcat | grep ReactNative
```

### Performance
```bash
# Enable performance monitor in app
# Shake device → "Show Performance Monitor"

# Or use Flipper
npx react-native-flipper
```

---

## 🚢 Deployment

### Expo Go (Development)
```bash
# Already works out of the box
npm start
# Scan QR code with Expo Go app
```

### TestFlight (iOS Beta)
```bash
eas build --platform ios --profile preview
eas submit --platform ios
```

### Internal Testing (Android)
```bash
eas build --platform android --profile preview
eas submit --platform android --track internal
```

---

## 🔍 Debug Commands

### React DevTools
```bash
# Install globally
npm install -g react-devtools

# Start DevTools
react-devtools

# Then in app: shake device → "Debug Remote JS"
```

### Element Inspector
```bash
# In app: shake device → "Show Element Inspector"
```

### Network Inspect
```bash
# In app: shake device → "Debug Network Requests"
```

---

## 📦 Package Scripts

From `package.json`:

```bash
npm start       # Start Expo dev server
npm run ios     # Start and open iOS simulator
npm run android # Start and open Android emulator
npm run web     # Start web version (not optimized)
npm test        # Run Jest tests
npm test:watch  # Run tests in watch mode
```

---

## 💡 Pro Tips

### Fast Iteration
```bash
# Terminal 1: Keep server running
npm start

# Terminal 2: Run tests on file change
npm test:watch

# Terminal 3: Type check
npx tsc --noEmit --watch
```

### Quick Testing
```bash
# 1. Seed data immediately after install
# 2. Keep Dev Menu bookmarked (⚙ on Home)
# 3. Use pull-to-refresh on Home screen
# 4. Reset DB often during testing
```

### Production Checklist
```bash
1. npx tsc --noEmit          # No TypeScript errors
2. npm test                  # All tests pass
3. npm start -- --clear      # Clean build runs
4. Test on real device       # Not just simulator
5. eas build --profile production
```

---

## 📝 Notes

- Always use `--legacy-peer-deps` for npm install (React 19 + WatermelonDB)
- TypeScript strict mode is enabled (catch errors early)
- Metro bundler caches aggressively (use `--clear` if issues)
- iOS requires macOS and Xcode
- Android requires Java 11+ and Android Studio

---

**Quick Reference**: `npm start` → `i` → Test app → `⚙` → Seed Data → Test features
