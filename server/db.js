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
    color: { type: String, default: 'emerald' },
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

export async function seedUserAccount(userId) {
  const starterHobbies = [
    {
      userId,
      name: 'Reading',
      icon: 'book',
      color: 'emerald',
      dailyGoalMins: 30,
      weeklyGoalMins: 180,
      tagline: 'Deep focus & paper pages',
      activity: {},
    },
    {
      userId,
      name: 'Guitar',
      icon: 'guitar',
      color: 'amber',
      dailyGoalMins: 25,
      weeklyGoalMins: 150,
      tagline: 'Fingerstyle & chord voicings',
      activity: {},
    },
    {
      userId,
      name: 'Calisthenics',
      icon: 'dumbbell',
      color: 'sky',
      dailyGoalMins: 35,
      weeklyGoalMins: 175,
      tagline: 'Strength, mobility & breath',
      activity: {},
    },
    {
      userId,
      name: 'Creative Coding',
      icon: 'code',
      color: 'violet',
      dailyGoalMins: 45,
      weeklyGoalMins: 240,
      tagline: 'Side projects & generative art',
      activity: {},
    },
  ];

  await Hobby.insertMany(starterHobbies);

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
      usageLogs: {},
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
      usageLogs: {},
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
      usageLogs: {},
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
      usageLogs: {},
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
