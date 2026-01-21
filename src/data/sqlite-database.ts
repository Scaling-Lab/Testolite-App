import * as SQLite from 'expo-sqlite';

// Database instance (singleton)
let db: SQLite.SQLiteDatabase | null = null;

// Initialize database with schema
export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('testolite.db');

  // Create tables
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY NOT NULL,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      goal_primary TEXT NOT NULL DEFAULT 'energy',
      reminders_enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      dirty INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS daily_checkins (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL UNIQUE,
      energy INTEGER NOT NULL,
      drive INTEGER NOT NULL,
      mood INTEGER NOT NULL,
      motivation INTEGER NOT NULL DEFAULT 3,
      sleep_quality INTEGER NOT NULL,
      sleep_hours REAL,
      session_completed INTEGER NOT NULL DEFAULT 0,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      dirty INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      id TEXT PRIMARY KEY NOT NULL,
      habit_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'done',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(habit_id, date)
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      age_range TEXT NOT NULL DEFAULT '30-39',
      primary_goal TEXT NOT NULL DEFAULT 'energy',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      started_at TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      dirty INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      dirty INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS habit_recommendations (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      habits_json TEXT NOT NULL,
      status_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      value INTEGER NOT NULL,
      achieved_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS weekly_reviews (
      id TEXT PRIMARY KEY NOT NULL,
      week_start TEXT NOT NULL,
      week_end TEXT NOT NULL,
      insights_json TEXT NOT NULL,
      preferences_json TEXT NOT NULL DEFAULT '{}',
      dismissed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY NOT NULL,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS habit_history (
      id TEXT PRIMARY KEY NOT NULL,
      habit_id TEXT NOT NULL,
      date_shown TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS habit_completions (
      id TEXT PRIMARY KEY NOT NULL,
      habit_id TEXT NOT NULL,
      date TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      skipped INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS core_weekly_habits (
      id TEXT PRIMARY KEY NOT NULL,
      week_start TEXT NOT NULL,
      habit_ids_json TEXT NOT NULL,
      completions_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS monthly_reviews (
      id TEXT PRIMARY KEY NOT NULL,
      month_start TEXT NOT NULL,
      month_end TEXT NOT NULL,
      insights_json TEXT NOT NULL,
      dismissed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_checkins_date ON daily_checkins(date);
    CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at);
    CREATE INDEX IF NOT EXISTS idx_recommendations_date ON recommendations(date);
    CREATE INDEX IF NOT EXISTS idx_habits_date ON habit_recommendations(date);
    CREATE INDEX IF NOT EXISTS idx_milestones_type ON milestones(type);
    CREATE INDEX IF NOT EXISTS idx_weekly_reviews_week ON weekly_reviews(week_start);
    CREATE INDEX IF NOT EXISTS idx_habit_history_date ON habit_history(date_shown);
    CREATE INDEX IF NOT EXISTS idx_habit_completions_date ON habit_completions(date);
    CREATE INDEX IF NOT EXISTS idx_core_weekly_habits_week ON core_weekly_habits(week_start);
    CREATE INDEX IF NOT EXISTS idx_monthly_reviews_month ON monthly_reviews(month_start);
    CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
    CREATE INDEX IF NOT EXISTS idx_habit_logs_habit ON habit_logs(habit_id);
  `);

  // Run migrations for existing databases
  await runMigrations(db);

  console.log('SQLite database initialized with full habit tracking tables');
  return db;
};

// Check if daily_checkins has UNIQUE constraint on date column
const hasDateUniqueConstraint = async (database: SQLite.SQLiteDatabase): Promise<boolean> => {
  try {
    // Check for UNIQUE constraint via index_list
    const indexes = await database.getAllAsync<{ name: string; unique: number }>(
      "PRAGMA index_list(daily_checkins)"
    );

    for (const idx of indexes) {
      if (idx.unique === 1) {
        const indexInfo = await database.getAllAsync<{ name: string }>(
          `PRAGMA index_info('${idx.name}')`
        );
        // Check if this unique index is only on the 'date' column
        if (indexInfo.length === 1 && indexInfo[0].name === 'date') {
          return true;
        }
      }
    }

    // Note: SQLite doesn't expose inline UNIQUE via table_info, so we rely on index_list
    return false;
  } catch (error) {
    console.error('Error checking UNIQUE constraint:', error);
    return false;
  }
};

// Migration to add UNIQUE constraint on date by recreating table
const migrateCheckinTableForUniqueDate = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  console.log('Migrating daily_checkins to add UNIQUE(date) constraint...');

  try {
    // Create new table with UNIQUE constraint
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS daily_checkins_new (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL UNIQUE,
        energy INTEGER NOT NULL,
        drive INTEGER NOT NULL,
        mood INTEGER NOT NULL,
        motivation INTEGER NOT NULL DEFAULT 3,
        sleep_quality INTEGER NOT NULL,
        sleep_hours REAL,
        session_completed INTEGER NOT NULL DEFAULT 0,
        note TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        dirty INTEGER NOT NULL DEFAULT 1
      );
    `);

    // Copy data from old table, keeping only the most recent entry per date
    await database.execAsync(`
      INSERT OR REPLACE INTO daily_checkins_new
        (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, note, created_at, updated_at, dirty)
      SELECT id, date, energy, drive, mood,
             COALESCE(motivation, 3),
             COALESCE(sleep_quality, 3),
             sleep_hours,
             session_completed,
             note,
             created_at,
             COALESCE(updated_at, created_at),
             COALESCE(dirty, 1)
      FROM daily_checkins
      GROUP BY date
      HAVING MAX(COALESCE(updated_at, created_at));
    `);

    // Drop old table
    await database.execAsync(`DROP TABLE daily_checkins;`);

    // Rename new table
    await database.execAsync(`ALTER TABLE daily_checkins_new RENAME TO daily_checkins;`);

    // Recreate index
    await database.execAsync(`CREATE INDEX IF NOT EXISTS idx_checkins_date ON daily_checkins(date);`);

    console.log('Migration complete: daily_checkins now has UNIQUE(date) constraint');
  } catch (error) {
    console.error('Error migrating daily_checkins table:', error);
    // Clean up partial migration
    try {
      await database.execAsync(`DROP TABLE IF EXISTS daily_checkins_new;`);
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }
};

// Run migrations for existing databases
const runMigrations = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  try {
    // Get current schema version
    const versionResult = await database.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version'
    );
    const currentVersion = versionResult?.user_version ?? 0;
    console.log(`Current DB version: ${currentVersion}`);

    // Get existing columns in daily_checkins
    const tableInfo = await database.getAllAsync<{ name: string }>(
      "PRAGMA table_info(daily_checkins)"
    );
    const existingColumns = new Set(tableInfo.map(col => col.name));
    console.log('Existing columns:', Array.from(existingColumns));

    // Migration: Add missing columns to daily_checkins
    const requiredColumns: { name: string; definition: string }[] = [
      { name: 'motivation', definition: 'INTEGER NOT NULL DEFAULT 3' },
      { name: 'sleep_hours', definition: 'REAL DEFAULT 7.0' },
      { name: 'sleep_quality', definition: 'INTEGER NOT NULL DEFAULT 3' },
    ];

    for (const col of requiredColumns) {
      if (!existingColumns.has(col.name)) {
        try {
          await database.runAsync(
            `ALTER TABLE daily_checkins ADD COLUMN ${col.name} ${col.definition}`
          );
          console.log(`Migration: Added column ${col.name}`);
        } catch (e) {
          console.log(`Column ${col.name} may already exist:`, e);
        }
      }
    }

    // Migration v4: Ensure UNIQUE constraint on daily_checkins.date
    if (currentVersion < 4) {
      const hasUniqueDate = await hasDateUniqueConstraint(database);
      if (!hasUniqueDate) {
        await migrateCheckinTableForUniqueDate(database);
      } else {
        console.log('UNIQUE(date) constraint already exists on daily_checkins');
      }
    }

    // Create habit_logs table if missing
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS habit_logs (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'done',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(habit_id, date)
      );
      CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
      CREATE INDEX IF NOT EXISTS idx_habit_logs_habit ON habit_logs(habit_id);
    `);

    // Create weekly_focus_habits table if missing (new)
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS weekly_focus_habits (
        id TEXT PRIMARY KEY NOT NULL,
        week_start TEXT NOT NULL UNIQUE,
        habit_ids_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_weekly_focus_week ON weekly_focus_habits(week_start);
    `);

    // Update version
    const targetVersion = 4;
    if (currentVersion < targetVersion) {
      await database.runAsync(`PRAGMA user_version = ${targetVersion}`);
      console.log(`DB version updated to ${targetVersion}`);
    }

    console.log('Migrations completed successfully');
  } catch (error) {
    console.error('Migration error:', error);
  }
};

// Check if all required columns exist (for debugging)
export const checkDatabaseSchema = async (): Promise<{ valid: boolean; columns: string[]; missing: string[] }> => {
  const database = await getDatabase();
  const tableInfo = await database.getAllAsync<{ name: string }>(
    "PRAGMA table_info(daily_checkins)"
  );
  const existingColumns = tableInfo.map(col => col.name);
  const required = ['id', 'date', 'energy', 'drive', 'mood', 'motivation', 'sleep_quality', 'sleep_hours', 'session_completed'];
  const missing = required.filter(col => !existingColumns.includes(col));

  return {
    valid: missing.length === 0,
    columns: existingColumns,
    missing,
  };
};

// Verify UNIQUE constraint on date and test upsert functionality
export interface UniqueConstraintVerification {
  hasUniqueConstraint: boolean;
  uniqueIndexName: string | null;
  upsertTestPassed: boolean;
  upsertTestError: string | null;
}

export const verifyCheckinUniqueConstraint = async (): Promise<UniqueConstraintVerification> => {
  const database = await getDatabase();
  let hasUniqueConstraint = false;
  let uniqueIndexName: string | null = null;
  let upsertTestPassed = false;
  let upsertTestError: string | null = null;

  try {
    // Check for UNIQUE constraint via index_list
    const indexes = await database.getAllAsync<{ name: string; unique: number }>(
      "PRAGMA index_list(daily_checkins)"
    );

    for (const idx of indexes) {
      if (idx.unique === 1) {
        const indexInfo = await database.getAllAsync<{ name: string }>(
          `PRAGMA index_info('${idx.name}')`
        );
        if (indexInfo.length === 1 && indexInfo[0].name === 'date') {
          hasUniqueConstraint = true;
          uniqueIndexName = idx.name;
          break;
        }
      }
    }

    // Test upsert: insert same date twice, should update instead of error
    const testDate = '__test_upsert_verification__';
    const testId1 = generateId();
    const testId2 = generateId();

    try {
      // First insert
      await database.runAsync(
        `INSERT INTO daily_checkins
         (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
         ON CONFLICT(date) DO UPDATE SET
           energy = excluded.energy,
           updated_at = excluded.updated_at`,
        [testId1, testDate, 3, 3, 3, 3, 3, 7, 0]
      );

      // Second insert with same date (should update)
      await database.runAsync(
        `INSERT INTO daily_checkins
         (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
         ON CONFLICT(date) DO UPDATE SET
           energy = excluded.energy,
           updated_at = excluded.updated_at`,
        [testId2, testDate, 5, 5, 5, 5, 5, 8, 1]
      );

      // Verify only one row exists for the test date
      const count = await database.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM daily_checkins WHERE date = ?',
        [testDate]
      );

      // Verify the energy was updated to 5
      const row = await database.getFirstAsync<{ energy: number }>(
        'SELECT energy FROM daily_checkins WHERE date = ?',
        [testDate]
      );

      if (count?.cnt === 1 && row?.energy === 5) {
        upsertTestPassed = true;
      } else {
        upsertTestError = `Expected 1 row with energy=5, got ${count?.cnt} rows with energy=${row?.energy}`;
      }
    } catch (error) {
      upsertTestError = error instanceof Error ? error.message : String(error);
    } finally {
      // Clean up test data
      await database.runAsync('DELETE FROM daily_checkins WHERE date = ?', [testDate]);
    }
  } catch (error) {
    upsertTestError = error instanceof Error ? error.message : String(error);
  }

  return {
    hasUniqueConstraint,
    uniqueIndexName,
    upsertTestPassed,
    upsertTestError,
  };
};

// Nuclear reset - drops and recreates all tables
export const nuclearReset = async (): Promise<void> => {
  const database = await getDatabase();

  // Drop all tables
  await database.execAsync(`
    DROP TABLE IF EXISTS daily_checkins;
    DROP TABLE IF EXISTS sessions;
    DROP TABLE IF EXISTS recommendations;
    DROP TABLE IF EXISTS habit_recommendations;
    DROP TABLE IF EXISTS milestones;
    DROP TABLE IF EXISTS weekly_reviews;
    DROP TABLE IF EXISTS user_preferences;
    DROP TABLE IF EXISTS habit_history;
    DROP TABLE IF EXISTS habit_completions;
    DROP TABLE IF EXISTS core_weekly_habits;
    DROP TABLE IF EXISTS monthly_reviews;
    DROP TABLE IF EXISTS habit_logs;
    DROP TABLE IF EXISTS weekly_focus_habits;
    DROP TABLE IF EXISTS profiles;
    DROP TABLE IF EXISTS user_profile;
    PRAGMA user_version = 0;
  `);

  // Reset singleton
  db = null;

  // Reinitialize
  await initDatabase();

  console.log('Nuclear reset complete - all tables recreated');
};

// Get database instance
export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!db) {
    return initDatabase();
  }
  return db;
};

// Generate UUID
export const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Reset database (for dev purposes)
export const resetDatabase = async (): Promise<void> => {
  const database = await getDatabase();
  await database.execAsync(`
    DELETE FROM daily_checkins;
    DELETE FROM sessions;
    DELETE FROM recommendations;
    DELETE FROM habit_recommendations;
    DELETE FROM milestones;
    DELETE FROM weekly_reviews;
    DELETE FROM user_preferences;
    DELETE FROM habit_history;
    DELETE FROM habit_completions;
    DELETE FROM core_weekly_habits;
    DELETE FROM monthly_reviews;
    DELETE FROM habit_logs;
  `);
  console.log('Database reset complete');
};

// Seed realistic test data (30 days)
export const seedTestData = async (): Promise<void> => {
  const database = await getDatabase();
  const now = new Date();

  // Generate 30 days of check-ins with realistic patterns
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Create realistic patterns: weekends slightly worse, recovery after bad days
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const baseEnergy = isWeekend ? 3 : 3.5;
    const baseDrive = isWeekend ? 2.8 : 3.3;
    const baseMood = 3.2;
    const baseMotivation = isWeekend ? 3 : 3.5;
    const baseSleep = isWeekend ? 3.8 : 3.2;

    // Add some randomness
    const randomize = (base: number): number => {
      const val = Math.round(base + (Math.random() - 0.5) * 2);
      return Math.max(1, Math.min(5, val));
    };

    const energy = randomize(baseEnergy);
    const drive = randomize(baseDrive);
    const mood = randomize(baseMood);
    const motivation = randomize(baseMotivation);
    const sleepQuality = randomize(baseSleep);

    // Sleep hours: correlate with sleep quality
    const baseSleepHours = sleepQuality === 5 ? 8 : sleepQuality === 4 ? 7.5 : sleepQuality === 3 ? 7 : sleepQuality === 2 ? 6 : 5.5;
    const sleepHours = Math.round((baseSleepHours + (Math.random() - 0.5)) * 2) / 2; // Round to 0.5

    // Protocol completion: 70% weekdays, 50% weekends
    const protocolRate = isWeekend ? 0.5 : 0.7;
    const sessionCompleted = Math.random() < protocolRate ? 1 : 0;

    const id = generateId();
    await database.runAsync(
      `INSERT OR REPLACE INTO daily_checkins
       (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, dateStr, energy, drive, mood, motivation, sleepQuality, sleepHours, sessionCompleted, new Date().toISOString()]
    );
  }

  console.log('Seeded 30 days of realistic test data');
};

// Seed low-sleep scenario (7 days)
export const seedLowSleepScenario = async (): Promise<void> => {
  const database = await getDatabase();
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Low sleep scenario: poor sleep quality and hours
    const sleepQuality = Math.floor(Math.random() * 2) + 1; // 1-2
    const sleepHours = 4 + Math.random() * 2; // 4-6 hours
    const energy = Math.floor(Math.random() * 2) + 1; // 1-2
    const drive = Math.floor(Math.random() * 2) + 2; // 2-3
    const mood = Math.floor(Math.random() * 2) + 2; // 2-3
    const motivation = Math.floor(Math.random() * 2) + 1; // 1-2
    const sessionCompleted = Math.random() < 0.3 ? 1 : 0; // Low completion rate

    const id = generateId();
    await database.runAsync(
      `INSERT OR REPLACE INTO daily_checkins
       (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, dateStr, energy, drive, mood, motivation, sleepQuality, Math.round(sleepHours * 2) / 2, sessionCompleted, new Date().toISOString()]
    );
  }

  console.log('Seeded 7 days of low-sleep scenario data');
};

// Seed mixed 7 days data for quick testing
export const seedMixedWeek = async (): Promise<void> => {
  const database = await getDatabase();
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Mixed data: varying quality
    const energy = Math.floor(Math.random() * 5) + 1;
    const drive = Math.floor(Math.random() * 5) + 1;
    const mood = Math.floor(Math.random() * 5) + 1;
    const motivation = Math.floor(Math.random() * 5) + 1;
    const sleepQuality = Math.floor(Math.random() * 5) + 1;
    const sleepHours = 5 + Math.random() * 4;
    const sessionCompleted = Math.random() < 0.6 ? 1 : 0;

    const id = generateId();
    await database.runAsync(
      `INSERT OR REPLACE INTO daily_checkins
       (id, date, energy, drive, mood, motivation, sleep_quality, sleep_hours, session_completed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, dateStr, energy, drive, mood, motivation, sleepQuality, Math.round(sleepHours * 2) / 2, sessionCompleted, new Date().toISOString()]
    );
  }

  console.log('Seeded 7 days of mixed test data');
};

// Get day status for calendar dots
export const getDayStatus = async (dateStr: string): Promise<{ hasCheckin: boolean; hasProtocol: boolean }> => {
  const database = await getDatabase();

  const checkin = await database.getFirstAsync<{ session_completed: number }>(
    'SELECT session_completed FROM daily_checkins WHERE date = ?',
    [dateStr]
  );

  return {
    hasCheckin: checkin !== null,
    hasProtocol: checkin?.session_completed === 1,
  };
};

// Get multiple days status (efficient batch query)
export const getMultipleDaysStatus = async (dates: string[]): Promise<Record<string, { hasCheckin: boolean; hasProtocol: boolean }>> => {
  const database = await getDatabase();

  const placeholders = dates.map(() => '?').join(',');
  const results = await database.getAllAsync<{ date: string; session_completed: number }>(
    `SELECT date, session_completed FROM daily_checkins WHERE date IN (${placeholders})`,
    dates
  );

  const statusMap: Record<string, { hasCheckin: boolean; hasProtocol: boolean }> = {};

  // Initialize all dates as no data
  dates.forEach(date => {
    statusMap[date] = { hasCheckin: false, hasProtocol: false };
  });

  // Fill in actual data
  results.forEach(row => {
    statusMap[row.date] = {
      hasCheckin: true,
      hasProtocol: row.session_completed === 1,
    };
  });

  return statusMap;
};
