import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { repo, sanitizeUser } from '../services/repository.ts';
import { hashResetToken, signToken } from '../utils/security.ts';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(16),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
});

authRouter.get('/admin-status', async (_req, res, next) => {
  try {
    const hasAdmin = await repo.hasAnyAdmin();
    const envConfigured = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
    res.json({
      adminSetupRequired: !hasAdmin && !envConfigured,
      hasAdmin,
    });
  } catch (err) {
    next(err);
  }
});

// One-time secure first-run admin bootstrap (locks itself permanently once an admin exists)
authRouter.post('/bootstrap-admin', async (req, res, next) => {
  try {
    const hasAdmin = await repo.hasAnyAdmin();
    if (hasAdmin || (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)) {
      res.status(403).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
      return;
    }

    const { name, email, password } = parsed.data;
    const existing = await repo.findUserByEmail(email);
    const passwordHash = await bcrypt.hash(password, 10);

    const adminUser = existing
      ? await repo.updateUser(existing._id, { name, passwordHash, role: 'admin', isBlocked: false })
      : await repo.createUser({ name, email, passwordHash, role: 'admin' });

    if (!adminUser) {
      res.status(500).json({ error: 'Could not initialize administrator account.' });
      return;
    }

    const token = signToken({
      sub: adminUser._id,
      email: adminUser.email,
      role: adminUser.role,
    });

    res.status(201).json({
      token,
      user: sanitizeUser(adminUser),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const { name, email, password } = parsed.data;
    const existing = await repo.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await repo.createUser({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    const token = signToken({
      sub: user._id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
      return;
    }

    const { email, password } = parsed.data;
    const user = await repo.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      sub: user._id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: sanitizeUser(req.user!) });
});

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
      return;
    }

    const user = await repo.findUserByEmail(parsed.data.email);
    let previewResetCode: string | undefined;

    if (user && !user.isBlocked) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await repo.updateUser(user._id, {
        resetTokenHash: tokenHash,
        resetTokenExpires: expires,
      });
      // In non-production preview without SMTP, return a notice only in dev mode
      if (process.env.NODE_ENV !== 'production') {
        previewResetCode = rawToken;
      }
    }

    res.json({
      message:
        'If an account exists for that email, a password reset code has been generated and is valid for 15 minutes.',
      ...(previewResetCode ? { previewResetCode } : {}),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
      return;
    }

    const tokenHash = hashResetToken(parsed.data.token);
    const user = await repo.findUserByResetTokenHash(tokenHash);
    if (!user) {
      res.status(400).json({ error: 'Reset code is invalid or has expired.' });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    await repo.updateUser(user._id, {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpires: null,
    });

    res.json({ message: 'Password updated successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
});
