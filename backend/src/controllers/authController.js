import { env } from '../config/env.js';
import { loginUser, registerUser } from '../services/authService.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function attachAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    maxAge: ONE_DAY_MS,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body || {};
  const { user, token } = await registerUser({ name, email, password });

  attachAuthCookie(res, token);
  res.status(201).json({
    success: true,
    data: { user },
  });
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  const { user, token } = await loginUser({ email, password });

  attachAuthCookie(res, token);
  res.status(200).json({
    success: true,
    data: { user },
  });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
}
