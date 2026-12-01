import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    accessMode: {
      type: String,
      enum: ['daily_cap', 'earned_access'],
      default: 'daily_cap',
    },
    acquiredBankMins: { type: Number, default: 0 },
    conversionRatio: { type: Number, default: 2 },
    breathDurationSecs: { type: Number, default: 5 },
  },
  { timestamps: true }
);

const hobbySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    icon: { type: String, default: 'palette' },
    dailyGoalMins: { type: Number, default: 25 },
    weeklyGoalMins: { type: Number, default: 150 },
    tagline: { type: String, default: 'Intentional daily practice' },
    /** Map of YYYY-MM-DD -> minutes logged */
    activity: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

const guardedAppSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    appKey: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    shortCode: { type: String, required: true },
    accentColor: { type: String, required: true },
    isGuarded: { type: Boolean, default: true },
    dailyCapMins: { type: Number, default: 25 },
    /** Map of YYYY-MM-DD -> minutes consumed */
    usageLogs: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

guardedAppSchema.index({ userId: 1, appKey: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
export const Hobby = mongoose.model('Hobby', hobbySchema);
export const GuardedApp = mongoose.model('GuardedApp', guardedAppSchema);

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, delta) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export async function seedUserAccount(userId) {
  const today = new Date();
  const todayKey = formatDateKey(today);

  const starterHobbies = [
    {
      name: 'Reading',
      icon: 'book',
      dailyGoalMins: 30,
      weeklyGoalMins: 180,
      tagline: 'Deep focus & paper pages',
      seed: 101,
      density: 0.72,
      minMins: 12,
      maxMins: 55,
      streak: 6,
    },
    {
      name: 'Guitar',
      icon: 'guitar',
      dailyGoalMins: 25,
      weeklyGoalMins: 150,
      tagline: 'Fingerstyle & chord voicings',
      seed: 204,
      density: 0.58,
      minMins: 10,
      maxMins: 48,
      streak: 3,
    },
    {
      name: 'Calisthenics',
      icon: 'dumbbell',
      dailyGoalMins: 35,
      weeklyGoalMins: 175,
      tagline: 'Strength, mobility & breath',
      seed: 309,
      density: 0.62,
      minMins: 20,
      maxMins: 60,
      streak: 4,
    },
    {
      name: 'Creative Coding',
      icon: 'code',
      dailyGoalMins: 45,
      weeklyGoalMins: 240,
      tagline: 'Side projects & generative art',
      seed: 415,
      density: 0.66,
      minMins: 15,
      maxMins: 75,
      streak: 2,
    },
  ];

  const hobbyDocs = starterHobbies.map((h) => {
    const activity = {};
    const rand = seededRandom(h.seed);
    for (let i = 98; i >= 1; i--) {
      const dateKey = formatDateKey(addDays(today, -i));
      if (i <= h.streak || rand() < h.density) {
        activity[dateKey] = Math.round(h.minMins + rand() * (h.maxMins - h.minMins));
      }
    }
    activity[todayKey] = 0;

    return {
      userId,
      name: h.name,
      icon: h.icon,
      dailyGoalMins: h.dailyGoalMins,
      weeklyGoalMins: h.weeklyGoalMins,
      tagline: h.tagline,
      activity,
    };
  });

  await Hobby.insertMany(hobbyDocs);

  const pastValues = [52, 44, 38, 49, 31, 28];
  const igPastLogs = {};
  for (let i = 6; i >= 1; i--) {
    igPastLogs[formatDateKey(addDays(today, -i))] = pastValues[6 - i];
  }

  const starterApps = [
    {
      userId,
      appKey: 'instagram',
      name: 'Instagram',
      category: 'Social Feed',
      shortCode: 'IG',
      accentColor: '#E1306C',
      isGuarded: true,
      dailyCapMins: 25,
      usageLogs: { ...igPastLogs, [todayKey]: 10 },
    },
    {
      userId,
      appKey: 'youtube',
      name: 'YouTube',
      category: 'Video Stream',
      shortCode: 'YT',
      accentColor: '#F59E0B',
      isGuarded: true,
      dailyCapMins: 30,
      usageLogs: { [todayKey]: 12 },
    },
    {
      userId,
      appKey: 'tiktok',
      name: 'TikTok',
      category: 'Short Video',
      shortCode: 'TT',
      accentColor: '#38BDF8',
      isGuarded: true,
      dailyCapMins: 15,
      usageLogs: { [todayKey]: 15 },
    },
    {
      userId,
      appKey: 'reddit',
      name: 'Reddit',
      category: 'Forums',
      shortCode: 'RD',
      accentColor: '#FB923C',
      isGuarded: true,
      dailyCapMins: 20,
      usageLogs: { [todayKey]: 5 },
    },
    {
      userId,
      appKey: 'x',
      name: 'X / Twitter',
      category: 'Microblog',
      shortCode: 'X',
      accentColor: '#94A3B8',
      isGuarded: false,
      dailyCapMins: 20,
      usageLogs: {},
    },
  ];

  await GuardedApp.insertMany(starterApps);
}

export async function ensureDemoUser() {
  const existing = await User.findOne({ email: 'demo@nirvana.app' });
  if (!existing) {
    const passwordHash = bcrypt.hashSync('nirvana123', 10);
    const demoUser = await User.create({
      name: 'Demo Creator',
      email: 'demo@nirvana.app',
      passwordHash,
    });
    await seedUserAccount(demoUser._id);
  }
}

export async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is not set in server/.env');
  }
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
  await ensureDemoUser();
}
