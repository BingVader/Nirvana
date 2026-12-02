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
    breathPauseEnabled: { type: Boolean, default: false },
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
    isArchived: { type: Boolean, default: false },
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
    packageName: { type: String, default: '' },
    category: { type: String, required: true },
    shortCode: { type: String, required: true },
    accentColor: { type: String, required: true },
    isGuarded: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
    instagramBlockScope: { type: String, enum: ['whole_app', 'reels_only'], default: 'whole_app' },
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
  // New accounts start empty so people can add their own hobbies and apps.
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
  await archiveLegacyStarterData();
  await ensureDemoUser();
}

async function archiveLegacyStarterData() {
  const users = await User.find({}, { _id: 1, createdAt: 1 });
  const starterHobbies = [
    ['Reading', 'book', 30, 180],
    ['Guitar', 'guitar', 25, 150],
    ['Calisthenics', 'dumbbell', 35, 175],
    ['Creative Coding', 'code', 45, 240],
  ];
  for (const user of users) {
    const seededBefore = new Date(new Date(user.createdAt).getTime() + 120_000);
    for (const [name, icon, dailyGoalMins, weeklyGoalMins] of starterHobbies) {
      await Hobby.updateMany(
        { userId: user._id, name, icon, dailyGoalMins, weeklyGoalMins, createdAt: { $lte: seededBefore }, isArchived: { $ne: true } },
        { $set: { isArchived: true } }
      );
    }
  }
  await GuardedApp.updateMany(
    { appKey: { $in: ['instagram', 'youtube', 'tiktok', 'reddit', 'x'] }, isArchived: { $ne: true } },
    { $set: { isArchived: true } }
  );
}
