import { getCookie, setCookie, deleteCookie } from '@tanstack/react-start/server';
import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/start';

const COOKIE = 'niics_admin';
const DEFAULT_USER = 'sibaqniics@gmail.com';
const DEFAULT_PASS = 'sibaq2k26';
const SESSION_DAYS = 7;

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomHex = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}

async function getAccount() {
  const existing = await zite.adminAccounts.findOne({});
  if (existing) return existing;
  const salt = randomHex(16);
  return zite.adminAccounts.create({
    record: { username: DEFAULT_USER, passwordSalt: salt, passwordHash: await hashPassword(DEFAULT_PASS, salt) },
  });
}

function tokens(acc: { sessionTokenHash?: string | null; sessionExpires?: string | null }) {
  if (!acc.sessionExpires || new Date(acc.sessionExpires).getTime() < Date.now()) return [];
  return (acc.sessionTokenHash ?? '').split(',').filter(Boolean);
}

export async function login(username: string, password: string) {
  const acc = await getAccount();
  const ok =
    (acc.username ?? '').toLowerCase() === username.trim().toLowerCase() &&
    (await hashPassword(password, acc.passwordSalt ?? '')) === acc.passwordHash;
  if (!ok) throw new ZiteError('UNAUTHORIZED', 'Incorrect username or password.');
  const token = randomHex();
  const list = [await sha(token), ...tokens(acc)].slice(0, 5);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await zite.adminAccounts.update({ id: acc.id, record: { sessionTokenHash: list.join(','), sessionExpires: expires.toISOString() } });
  setCookie(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/', expires });
}

export async function currentAdmin() {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const acc = await getAccount();
  return tokens(acc).includes(await sha(token)) ? acc : null;
}

export async function requireAdmin() {
  const acc = await currentAdmin();
  if (!acc) throw new ZiteError('UNAUTHORIZED', 'Please log in as admin.');
  return acc;
}

export async function logoutAdmin() {
  const acc = await currentAdmin();
  const token = getCookie(COOKIE);
  if (acc && token) {
    const h = await sha(token);
    await zite.adminAccounts.update({ id: acc.id, record: { sessionTokenHash: tokens(acc).filter(t => t !== h).join(',') } });
  }
  deleteCookie(COOKIE, { path: '/', secure: true, sameSite: 'none', partitioned: true });
}

export async function changeCredentials(currentPassword: string, username: string, newPassword?: string) {
  const acc = await requireAdmin();
  if ((await hashPassword(currentPassword, acc.passwordSalt ?? '')) !== acc.passwordHash)
    throw new ZiteError('BAD_REQUEST', 'Current password is incorrect.');
  const record: Record<string, string> = { username: username.trim() };
  if (newPassword) {
    const salt = randomHex(16);
    record.passwordSalt = salt;
    record.passwordHash = await hashPassword(newPassword, salt);
  }
  await zite.adminAccounts.update({ id: acc.id, record });
}
