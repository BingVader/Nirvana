import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { GuardedApp, Hobby, User, connectDB, seedUserAccount } from './db.js';

try {
  process.loadEnvFile(new URL('./.env', import.meta.url));
} catch {
  // .env is optional; defaults below are used if absent
}

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nirvana';
const JWT_SECRET = process.env.JWT_SECRET || 'nirvana-dev-secret-change-in-prod';

const app = express();
app.use(cors());
app.use(express.json());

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

function signToken(user) {
  return jwt.sign({ userId: String(user._id), email: user.email }, JWT_SECRET, {
    expiresIn: '30d',
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

const healthResponse = (_req, res) => {
  res.json({ ok: true, service: 'nirvana-backend', database: 'mongodb' });
};

app.get('/health', healthResponse);
app.get('/api/health', healthResponse);

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || 'Creator';
    const cleanPass = String(password || '');

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanPass.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(cleanPass, 10);
    const createdUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
    });

    await seedUserAccount(createdUser._id);

    const user = { id: String(createdUser._id), name: createdUser.name, email: createdUser.email };
    const token = signToken(createdUser);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    const row = await User.findOne({ email: cleanEmail });
    if (!row || !bcrypt.compareSync(cleanPass, row.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = { id: String(row._id), name: row.name, email: row.email };
    const token = signToken(row);
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

app.get('/api/state', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const hobbyDocs = await Hobby.find({ userId: user._id }).sort({ createdAt: -1 });
    const appDocs = await GuardedApp.find({ userId: user._id }).sort({ createdAt: 1 });

    const hobbies = hobbyDocs.map((h) => ({
      id: String(h._id),
      name: h.name,
      icon: h.icon,
      color: h.color || 'emerald',
      dailyGoalMins: h.dailyGoalMins,
      weeklyGoalMins: h.weeklyGoalMins,
      tagline: h.tagline,
      isArchived: h.isArchived || false,
      activity: Object.fromEntries(h.activity || new Map()),
    }));

    const today = new Date();
    const todayKey = formatDateKey(today);
    const pastTotalsByDate = new Map();

    const guardedApps = appDocs.map((a) => {
      const logs = a.usageLogs || new Map();
      let usedToday = 0;
      for (const [dk, mins] of logs.entries()) {
        if (dk === todayKey) {
          usedToday += mins;
        } else {
          pastTotalsByDate.set(dk, (pastTotalsByDate.get(dk) || 0) + mins);
        }
      }
      return {
        id: a.appKey,
        name: a.name,
        packageName: a.packageName || '',
        category: a.category,
        shortCode: a.shortCode,
        accentColor: a.accentColor,
        isGuarded: a.isGuarded,
        isArchived: a.isArchived || false,
        instagramBlockScope: a.instagramBlockScope || 'whole_app',
        dailyCapMins: a.dailyCapMins,
        usedTodayMins: usedToday,
      };
    });

    const pastConsumption = [];
    for (let i = 6; i >= 1; i--) {
      const dk = formatDateKey(addDays(today, -i));
      pastConsumption.push({
        dateKey: dk,
        minutes: pastTotalsByDate.get(dk) || 0,
      });
    }

    res.json({
      user: { id: String(user._id), name: user.name, email: user.email },
      settings: {
        accessMode: user.accessMode,
        acquiredBankMins: user.acquiredBankMins,
        conversionRatio: user.conversionRatio,
        breathPauseEnabled: Boolean(user.breathPauseEnabled),
        breathDurationSecs: user.breathDurationSecs,
      },
      hobbies,
      guardedApps,
      pastConsumption,
    });
  } catch (err) {
    console.error('State error:', err);
    res.status(500).json({ error: 'Failed to load state.' });
  }
});

app.patch('/api/settings', requireAuth, async (req, res) => {
  try {
    const { accessMode, acquiredBankMins, conversionRatio, breathPauseEnabled, breathDurationSecs } = req.body || {};
    const update = {};
    if (accessMode !== undefined) update.accessMode = accessMode;
    if (acquiredBankMins !== undefined) update.acquiredBankMins = acquiredBankMins;
    if (conversionRatio !== undefined) update.conversionRatio = conversionRatio;
    if (breathPauseEnabled !== undefined) update.breathPauseEnabled = breathPauseEnabled;
    if (breathDurationSecs !== undefined) update.breathDurationSecs = breathDurationSecs;

    const user = await User.findByIdAndUpdate(req.userId, update, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      accessMode: user.accessMode,
      acquiredBankMins: user.acquiredBankMins,
      conversionRatio: user.conversionRatio,
      breathPauseEnabled: Boolean(user.breathPauseEnabled),
      breathDurationSecs: user.breathDurationSecs,
    });
  } catch (err) {
    console.error('Settings error:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

app.post('/api/hobbies', requireAuth, async (req, res) => {
  try {
    const { name, icon, color, dailyGoalMins, weeklyGoalMins, tagline } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Hobby name is required.' });
    }

    const created = await Hobby.create({
      userId: req.userId,
      name: cleanName,
      icon: icon || 'palette',
      color: color || 'emerald',
      dailyGoalMins: Number(dailyGoalMins) || 25,
      weeklyGoalMins: Number(weeklyGoalMins) || 150,
      tagline: String(tagline || '').trim() || 'Intentional daily practice',
      activity: {},
    });

    res.status(201).json({
      id: String(created._id),
      name: created.name,
      icon: created.icon,
      color: created.color,
      dailyGoalMins: created.dailyGoalMins,
      weeklyGoalMins: created.weeklyGoalMins,
      tagline: created.tagline,
      activity: {},
    });
  } catch (err) {
    console.error('Create hobby error:', err);
    res.status(500).json({ error: 'Failed to create hobby.' });
  }
});

app.delete('/api/hobbies/:id', requireAuth, async (req, res) => {
  try {
    const keepData = req.body?.keepData === true;
    const query = { _id: req.params.id, userId: req.userId };
    const hobby = keepData
      ? await Hobby.findOneAndUpdate(query, { isArchived: true }, { new: true })
      : await Hobby.findOneAndDelete(query);
    if (!hobby) return res.status(404).json({ error: 'Hobby not found.' });
    res.json({ ok: true, keptData: keepData });
  } catch (err) {
    console.error('Delete hobby error:', err);
    res.status(500).json({ error: 'Failed to remove hobby.' });
  }
});

app.post('/api/hobbies/:id/log', requireAuth, async (req, res) => {
  try {
    const hobbyId = req.params.id;
    const { dateKey, minutes, mode = 'add' } = req.body || {};
    const rawMins = Math.max(0, Math.floor(Number(minutes) || 0));
    const mins = mode === 'set' ? rawMins : Math.max(1, rawMins);
    const dk = dateKey || formatDateKey(new Date());

    const hobby = await Hobby.findOne({ _id: hobbyId, userId: req.userId });
    if (!hobby) {
      return res.status(404).json({ error: 'Hobby not found' });
    }

    const prevMins = hobby.activity.get(dk) || 0;
    const nextMins = mode === 'set' ? mins : prevMins + mins;
    const deltaMins = nextMins - prevMins;

    if (nextMins <= 0) {
      hobby.activity.delete(dk);
    } else {
      hobby.activity.set(dk, nextMins);
    }
    await hobby.save();

    const user = await User.findById(req.userId);
    const ratio = user?.conversionRatio || 2;
    const earned =
      deltaMins >= 0
        ? Math.floor(deltaMins / ratio)
        : -Math.ceil(Math.abs(deltaMins) / ratio);
    const newBank = Math.max(0, (user?.acquiredBankMins || 0) + earned);
    if (user) {
      user.acquiredBankMins = newBank;
      await user.save();
    }

    res.json({
      hobbyId: String(hobby._id),
      dateKey: dk,
      totalMinutesForDay: nextMins,
      earnedBankMins: earned,
      acquiredBankMins: newBank,
    });
  } catch (err) {
    console.error('Log hobby error:', err);
    res.status(500).json({ error: 'Failed to log hobby session.' });
  }
});

app.patch('/api/apps/:appKey', requireAuth, async (req, res) => {
  try {
    const appKey = req.params.appKey;
    const { isGuarded, dailyCapMins, instagramBlockScope } = req.body || {};
    const update = {};
    if (typeof isGuarded === 'boolean') update.isGuarded = isGuarded;
    if (typeof dailyCapMins === 'number') update.dailyCapMins = dailyCapMins;
    if (instagramBlockScope === 'whole_app' || instagramBlockScope === 'reels_only') {
      update.instagramBlockScope = instagramBlockScope;
    }

    const updated = await GuardedApp.findOneAndUpdate(
      { userId: req.userId, appKey },
      update,
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Guarded app not found' });
    }

    res.json({
      appKey: updated.appKey,
      isGuarded: updated.isGuarded,
      dailyCapMins: updated.dailyCapMins,
      instagramBlockScope: updated.instagramBlockScope,
    });
  } catch (err) {
    console.error('Update app error:', err);
    res.status(500).json({ error: 'Failed to update app settings.' });
  }
});

app.post('/api/apps', requireAuth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const packageName = String(req.body?.packageName || '').trim();
    if (!name || !packageName) return res.status(400).json({ error: 'App name and package are required.' });
    const shortCode = name.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || 'AP';
    const appDoc = await GuardedApp.findOneAndUpdate(
      { userId: req.userId, appKey: packageName },
      { $setOnInsert: { userId: req.userId, appKey: packageName, packageName, name, category: 'Device app', shortCode, accentColor: '#38BDF8', isGuarded: true, dailyCapMins: 25, usageLogs: {} } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ id: appDoc.appKey, name: appDoc.name, packageName: appDoc.packageName, category: appDoc.category, shortCode: appDoc.shortCode, accentColor: appDoc.accentColor, isGuarded: appDoc.isGuarded, instagramBlockScope: appDoc.instagramBlockScope, dailyCapMins: appDoc.dailyCapMins, usedTodayMins: 0 });
  } catch (err) {
    console.error('Add app error:', err);
    res.status(500).json({ error: 'Failed to add app.' });
  }
});

app.post('/api/apps/:appKey/consume', requireAuth, async (req, res) => {
  try {
    const appKey = req.params.appKey;
    const { dateKey, minutes } = req.body || {};
    const mins = Math.max(1, Math.floor(Number(minutes) || 0));
    const dk = dateKey || formatDateKey(new Date());

    const guardedApp = await GuardedApp.findOne({ userId: req.userId, appKey });
    if (!guardedApp) {
      return res.status(404).json({ error: 'Guarded app not found' });
    }

    const prevUsed = guardedApp.usageLogs.get(dk) || 0;
    guardedApp.usageLogs.set(dk, prevUsed + mins);
    await guardedApp.save();

    const user = await User.findById(req.userId);
    let nextBank = user?.acquiredBankMins || 0;
    if (user && user.accessMode === 'earned_access') {
      nextBank = Math.max(0, nextBank - mins);
      user.acquiredBankMins = nextBank;
      await user.save();
    }

    res.json({ appKey, dateKey: dk, consumed: mins, acquiredBankMins: nextBank });
  } catch (err) {
    console.error('Consume app error:', err);
    res.status(500).json({ error: 'Failed to record app usage.' });
  }
});

connectDB(MONGO_URI)
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Nirvana backend listening on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
