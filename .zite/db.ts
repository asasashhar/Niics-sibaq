import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type Client, type InValue, type Row } from '@libsql/client/http';

/**
 * Turso (libSQL over HTTPS) data layer implementing the `zitejs/db` table interface.
 * All queries are strictly parameterized and credentials are read from server-side `process.env`.
 */

type BaseRecord = {
  id: string;
  createdAt?: string;
  [key: string]: unknown;
};

type FilterValue =
  | string
  | number
  | boolean
  | null
  | { contains?: string; equals?: unknown };

type FindAllOptions = {
  limit?: number;
  filters?: Record<string, FilterValue>;
};

type FindOneOptions = {
  id?: string;
  filters?: Record<string, FilterValue>;
};

export interface CategoryRecord extends BaseRecord {
  name?: string;
  description?: string;
  displayOrder?: number;
}

export interface ClassRecord extends BaseRecord {
  name?: string;
  category?: string[];
}

export interface StudentRecord extends BaseRecord {
  chessNo?: string;
  fullName?: string;
  class?: string[];
  photoUrl?: string | null;
}

export interface ProgramRecord extends BaseRecord {
  title?: string;
  category?: string[];
  programType?: 'Single' | 'Group' | 'Stage' | 'Off-Stage';
}

export interface AchievementRecord extends BaseRecord {
  label?: string;
  student?: string[];
  program?: string[];
  position?: string;
  grade?: string;
  points?: number;
  memberIdsJson?: string | null;
}

export interface HeroSettingsRecord extends BaseRecord {
  badgeText?: string;
  headline?: string;
  subheadline?: string;
  ctaPrimaryText?: string;
  ctaSecondaryText?: string;
  heroImagesJson?: string;
  trophyImageUrl?: string | null;
  trophyCaption?: string;
}

export interface AdminEmailRecord extends BaseRecord {
  email?: string;
}

export interface AdminAccountRecord extends BaseRecord {
  username?: string;
  passwordHash?: string;
  passwordSalt?: string;
  sessionTokenHash?: string;
  sessionExpires?: string;
}

type FieldMapping = {
  column: string;
  linked?: boolean;
  type?: 'string' | 'number' | 'nullableString';
};

type TableConfig<T extends BaseRecord> = {
  table: string;
  prefix: string;
  fields: Record<string, FieldMapping>;
  defaultOrderBy?: string;
};

function parseEnvFile(content: string) {
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function readEnvFirst(keys: string[]): string | undefined {
  for (const key of keys) {
    const direct = process.env[key]?.trim();
    if (direct) return direct;
  }
  const wanted = new Set(keys.map(k => k.toLowerCase()));
  for (const [k, v] of Object.entries(process.env)) {
    if (wanted.has(k.trim().toLowerCase()) && typeof v === 'string' && v.trim()) {
      return v.trim();
    }
  }
  return undefined;
}

const URL_ENV_KEYS = [
  'TURSO_DATABASE_URL',
  'TURSO_DB_URL',
  'LIBSQL_URL',
  'LIBSQL_DATABASE_URL',
  'DATABASE_URL',
  'VITE_TURSO_DATABASE_URL',
  'NEXT_PUBLIC_TURSO_DATABASE_URL',
];

const TOKEN_ENV_KEYS = [
  'TURSO_AUTH_TOKEN',
  'TURSO_DB_AUTH_TOKEN',
  'TURSO_TOKEN',
  'LIBSQL_AUTH_TOKEN',
  'DATABASE_AUTH_TOKEN',
  'VITE_TURSO_AUTH_TOKEN',
  'NEXT_PUBLIC_TURSO_AUTH_TOKEN',
];

function cleanEnvValue(value: string | undefined, prefixRe: RegExp): string | undefined {
  if (!value) return undefined;
  let cleaned = value.trim().replace(/^["']|["']$/g, '').trim();
  cleaned = cleaned.replace(prefixRe, '').trim();
  return cleaned || undefined;
}

function loadServerEnv() {
  if (readEnvFirst(URL_ENV_KEYS) && readEnvFirst(TOKEN_ENV_KEYS)) return;
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), '..'),
    path.resolve(process.cwd(), '../..'),
  ];
  try {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(
      path.resolve(dir, '..'),
      path.resolve(dir, '../..'),
      path.resolve(dir, '../../..'),
      path.resolve(dir, '../../../..'),
    );
  } catch {
    // Ignore non-file import.meta.url environments
  }
  for (const base of new Set(candidates)) {
    for (const file of ['.env.local', '.env']) {
      const fullPath = path.join(base, file);
      if (fs.existsSync(fullPath)) {
        try {
          parseEnvFile(fs.readFileSync(fullPath, 'utf8'));
        } catch {
          // Ignore unreadable env files
        }
      }
    }
  }
}

const globalState = globalThis as typeof globalThis & {
  __tursoClient?: Client;
  __tursoInitPromise?: Promise<void>;
};

function getTursoClient(): Client {
  if (globalState.__tursoClient) return globalState.__tursoClient;
  loadServerEnv();
  const rawUrl = cleanEnvValue(readEnvFirst(URL_ENV_KEYS), /^(?:url|database\s*url)\s*:\s*/i);
  const authToken = cleanEnvValue(readEnvFirst(TOKEN_ENV_KEYS), /^(?:auth\s*)?token\s*:\s*/i);
  if (!rawUrl) {
    throw new Error(
      'TURSO_DATABASE_URL is not configured in server environment. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in your hosting Environment Variables (e.g., Vercel → Settings → Environment Variables) and redeploy.',
    );
  }
  const url = rawUrl.replace(/^libsql:\/\//i, 'https://');
  globalState.__tursoClient = createClient({
    url,
    authToken: authToken || undefined,
  });
  return globalState.__tursoClient;
}

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    chess_no TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
    photo_url TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS programs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    program_type TEXT NOT NULL DEFAULT 'Single',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL DEFAULT '',
    student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
    program_id TEXT REFERENCES programs(id) ON DELETE CASCADE,
    position TEXT NOT NULL DEFAULT 'A Grade',
    grade TEXT,
    points INTEGER NOT NULL DEFAULT 0,
    member_ids TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS hero_settings (
    id TEXT PRIMARY KEY,
    badge_text TEXT NOT NULL DEFAULT '',
    headline TEXT NOT NULL DEFAULT '',
    subheadline TEXT NOT NULL DEFAULT '',
    cta_primary_text TEXT NOT NULL DEFAULT '',
    cta_secondary_text TEXT NOT NULL DEFAULT '',
    hero_images_json TEXT NOT NULL DEFAULT '[]',
    trophy_image_url TEXT,
    trophy_caption TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_emails (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_accounts (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    session_token_hash TEXT NOT NULL DEFAULT '',
    session_expires TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_classes_category_id ON classes(category_id)`,
  `CREATE INDEX IF NOT EXISTS idx_students_class_id ON students(class_id)`,
  `CREATE INDEX IF NOT EXISTS idx_programs_category_id ON programs(category_id)`,
  `CREATE INDEX IF NOT EXISTS idx_achievements_student_id ON achievements(student_id)`,
  `CREATE INDEX IF NOT EXISTS idx_achievements_program_id ON achievements(program_id)`,
];

async function initDatabase(): Promise<void> {
  const client = getTursoClient();
  await client.batch(
    SCHEMA_STATEMENTS.map(sql => ({ sql, args: [] })),
    'write',
  );

  // Ensure newer trophy columns exist if hero_settings was previously created without them
  const heroCols = await client.execute('PRAGMA table_info(hero_settings)');
  const colNames = new Set(heroCols.rows.map(r => String(r.name ?? '')));
  if (!colNames.has('trophy_image_url')) {
    await client.execute('ALTER TABLE hero_settings ADD COLUMN trophy_image_url TEXT');
  }
  if (!colNames.has('trophy_caption')) {
    await client.execute("ALTER TABLE hero_settings ADD COLUMN trophy_caption TEXT NOT NULL DEFAULT ''");
  }

  // Ensure member_ids column exists on achievements for group program member tracking
  const achCols = await client.execute('PRAGMA table_info(achievements)');
  const achColNames = new Set(achCols.rows.map(r => String(r.name ?? '')));
  if (!achColNames.has('member_ids')) {
    await client.execute('ALTER TABLE achievements ADD COLUMN member_ids TEXT');
  }

  // Seed initial default Hero Settings row if none exists
  const heroCount = await client.execute('SELECT COUNT(*) AS cnt FROM hero_settings');
  if (Number(heroCount.rows[0]?.cnt ?? 0) === 0) {
    await client.execute({
      sql: `INSERT INTO hero_settings (
        id, badge_text, headline, subheadline, cta_primary_text, cta_secondary_text,
        hero_images_json, trophy_image_url, trophy_caption, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        'hero_main',
        '1st Position Overall · Darul Huda Intercollegiate Program',
        'NIICS Clinches 1st Position Overall',
        'Celebrating every NIICS student who carried our campus to the summit of the Darul Huda Islamic University Intercollegiate Program.',
        'Meet the Achievers',
        'View Leaderboard',
        '[]',
        null,
        'Overall Championship Trophy · 1st Position',
        new Date().toISOString(),
      ],
    });
  }

  // Seed default authorized admin email if none exists
  const emailCount = await client.execute('SELECT COUNT(*) AS cnt FROM admin_emails');
  if (Number(emailCount.rows[0]?.cnt ?? 0) === 0) {
    await client.execute({
      sql: 'INSERT OR IGNORE INTO admin_emails (id, email, created_at) VALUES (?, ?, ?)',
      args: ['adm_email_1', 'sibaqniics@gmail.com', new Date().toISOString()],
    });
  }
}

export function ensureSchema(): Promise<void> {
  if (!globalState.__tursoInitPromise) {
    globalState.__tursoInitPromise = initDatabase().catch(err => {
      globalState.__tursoInitPromise = undefined;
      throw err;
    });
  }
  return globalState.__tursoInitPromise;
}

function toDbValue(value: unknown, mapping: FieldMapping): InValue {
  if (mapping.linked) {
    if (Array.isArray(value)) return value.length > 0 && value[0] ? String(value[0]) : null;
    if (typeof value === 'string' && value.length > 0) return value;
    return null;
  }
  if (value === undefined || value === null) {
    if (mapping.type === 'number') return 0;
    if (mapping.type === 'nullableString') return null;
    return '';
  }
  if (mapping.type === 'number') {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  if (mapping.type === 'nullableString') {
    const s = String(value);
    return s.length > 0 ? s : null;
  }
  return String(value);
}

function fromRow<T extends BaseRecord>(row: Row, config: TableConfig<T>): T {
  const out: Record<string, unknown> = {
    id: String(row.id ?? ''),
    createdAt: row.created_at ? String(row.created_at) : '',
  };
  for (const [sdkField, mapping] of Object.entries(config.fields)) {
    const raw = row[mapping.column];
    if (mapping.linked) {
      out[sdkField] = raw ? [String(raw)] : [];
    } else if (mapping.type === 'number') {
      out[sdkField] = raw === null || raw === undefined ? 0 : Number(raw);
    } else if (mapping.type === 'nullableString') {
      out[sdkField] = raw === null || raw === undefined || raw === '' ? null : String(raw);
    } else {
      out[sdkField] = raw === null || raw === undefined ? '' : String(raw);
    }
  }
  return out as T;
}

function buildWhereClause<T extends BaseRecord>(
  config: TableConfig<T>,
  filters?: Record<string, FilterValue>,
): { where: string; args: InValue[] } {
  if (!filters || Object.keys(filters).length === 0) {
    return { where: '', args: [] };
  }
  const clauses: string[] = [];
  const args: InValue[] = [];
  for (const [key, expected] of Object.entries(filters)) {
    const column = key === 'id' ? 'id' : config.fields[key]?.column;
    if (!column) continue;
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if (typeof expected.contains === 'string') {
        clauses.push(`LOWER(${column}) LIKE LOWER(?)`);
        args.push(`%${expected.contains}%`);
      } else if ('equals' in expected) {
        if (expected.equals === null) {
          clauses.push(`${column} IS NULL`);
        } else {
          clauses.push(`${column} = ?`);
          args.push(expected.equals as InValue);
        }
      }
    } else if (expected === null) {
      clauses.push(`${column} IS NULL`);
    } else if (typeof expected === 'string') {
      clauses.push(`LOWER(${column}) = LOWER(?)`);
      args.push(expected);
    } else {
      clauses.push(`${column} = ?`);
      args.push(expected as InValue);
    }
  }
  return {
    where: clauses.length > 0 ? ` WHERE ${clauses.join(' AND ')}` : '',
    args,
  };
}

class TursoTable<T extends BaseRecord> {
  private config: TableConfig<T>;

  constructor(config: TableConfig<T>) {
    this.config = config;
  }

  private generateId() {
    return `${this.config.prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }

  async findAll(options: FindAllOptions = {}): Promise<{ records: T[] }> {
    await ensureSchema();
    const client = getTursoClient();
    const { where, args } = buildWhereClause(this.config, options.filters);
    const orderBy = this.config.defaultOrderBy ? ` ORDER BY ${this.config.defaultOrderBy}` : '';
    let limitClause = '';
    if (typeof options.limit === 'number' && options.limit > 0) {
      limitClause = ' LIMIT ?';
      args.push(Math.min(Math.floor(options.limit), 5000));
    }
    const res = await client.execute({
      sql: `SELECT * FROM ${this.config.table}${where}${orderBy}${limitClause}`,
      args,
    });
    return { records: res.rows.map(row => fromRow(row, this.config)) };
  }

  async findOne(options: FindOneOptions = {}): Promise<T | null> {
    await ensureSchema();
    const client = getTursoClient();
    if (options.id) {
      const res = await client.execute({
        sql: `SELECT * FROM ${this.config.table} WHERE id = ? LIMIT 1`,
        args: [options.id],
      });
      return res.rows[0] ? fromRow(res.rows[0], this.config) : null;
    }
    const { where, args } = buildWhereClause(this.config, options.filters);
    const res = await client.execute({
      sql: `SELECT * FROM ${this.config.table}${where} LIMIT 1`,
      args,
    });
    return res.rows[0] ? fromRow(res.rows[0], this.config) : null;
  }

  async create({ record }: { record: Partial<T> }): Promise<T> {
    await ensureSchema();
    const client = getTursoClient();
    const id = this.generateId();
    const createdAt = new Date().toISOString();
    const columns = ['id', 'created_at'];
    const args: InValue[] = [id, createdAt];
    for (const [sdkField, mapping] of Object.entries(this.config.fields)) {
      if (sdkField in record) {
        columns.push(mapping.column);
        args.push(toDbValue(record[sdkField], mapping));
      }
    }
    const placeholders = columns.map(() => '?').join(', ');
    await client.execute({
      sql: `INSERT INTO ${this.config.table} (${columns.join(', ')}) VALUES (${placeholders})`,
      args,
    });
    const inserted = await this.findOne({ id });
    if (!inserted) throw new Error(`Failed to read back created ${this.config.table} record.`);
    return inserted;
  }

  async bulkCreate({ records }: { records: Partial<T>[] }): Promise<{ records: T[] }> {
    await ensureSchema();
    if (records.length === 0) return { records: [] };
    const client = getTursoClient();
    const now = new Date().toISOString();
    const statements: { sql: string; args: InValue[] }[] = [];
    const ids: string[] = [];

    for (const record of records) {
      const id = this.generateId();
      ids.push(id);
      const columns = ['id', 'created_at'];
      const args: InValue[] = [id, now];
      for (const [sdkField, mapping] of Object.entries(this.config.fields)) {
        if (sdkField in record) {
          columns.push(mapping.column);
          args.push(toDbValue(record[sdkField], mapping));
        }
      }
      const placeholders = columns.map(() => '?').join(', ');
      statements.push({
        sql: `INSERT INTO ${this.config.table} (${columns.join(', ')}) VALUES (${placeholders})`,
        args,
      });
    }

    await client.batch(statements, 'write');
    const created: T[] = [];
    for (const id of ids) {
      const rec = await this.findOne({ id });
      if (rec) created.push(rec);
    }
    return { records: created };
  }

  async update({ id, record }: { id: string; record: Partial<T> }): Promise<T> {
    await ensureSchema();
    const client = getTursoClient();
    const sets: string[] = [];
    const args: InValue[] = [];
    for (const [sdkField, mapping] of Object.entries(this.config.fields)) {
      if (sdkField in record) {
        sets.push(`${mapping.column} = ?`);
        args.push(toDbValue(record[sdkField], mapping));
      }
    }
    if (sets.length > 0) {
      args.push(id);
      await client.execute({
        sql: `UPDATE ${this.config.table} SET ${sets.join(', ')} WHERE id = ?`,
        args,
      });
    }
    const updated = await this.findOne({ id });
    if (!updated) throw new Error(`Record not found in ${this.config.table}: ${id}`);
    return updated;
  }

  async delete({ id }: { id: string }): Promise<{ id: string }> {
    await ensureSchema();
    const client = getTursoClient();
    await client.execute({
      sql: `DELETE FROM ${this.config.table} WHERE id = ?`,
      args: [id],
    });
    return { id };
  }
}

export const zite = {
  categories: new TursoTable<CategoryRecord>({
    table: 'categories',
    prefix: 'cat',
    defaultOrderBy: 'display_order ASC, name ASC',
    fields: {
      name: { column: 'name', type: 'string' },
      description: { column: 'description', type: 'string' },
      displayOrder: { column: 'display_order', type: 'number' },
    },
  }),
  classes: new TursoTable<ClassRecord>({
    table: 'classes',
    prefix: 'cls',
    defaultOrderBy: 'name ASC',
    fields: {
      name: { column: 'name', type: 'string' },
      category: { column: 'category_id', linked: true },
    },
  }),
  students: new TursoTable<StudentRecord>({
    table: 'students',
    prefix: 'stu',
    defaultOrderBy: 'chess_no ASC',
    fields: {
      chessNo: { column: 'chess_no', type: 'string' },
      fullName: { column: 'full_name', type: 'string' },
      class: { column: 'class_id', linked: true },
      photoUrl: { column: 'photo_url', type: 'nullableString' },
    },
  }),
  programs: new TursoTable<ProgramRecord>({
    table: 'programs',
    prefix: 'prg',
    defaultOrderBy: 'title ASC',
    fields: {
      title: { column: 'title', type: 'string' },
      category: { column: 'category_id', linked: true },
      programType: { column: 'program_type', type: 'string' },
    },
  }),
  achievements: new TursoTable<AchievementRecord>({
    table: 'achievements',
    prefix: 'ach',
    defaultOrderBy: 'created_at DESC',
    fields: {
      label: { column: 'label', type: 'string' },
      student: { column: 'student_id', linked: true },
      program: { column: 'program_id', linked: true },
      position: { column: 'position', type: 'string' },
      grade: { column: 'grade', type: 'nullableString' },
      points: { column: 'points', type: 'number' },
      memberIdsJson: { column: 'member_ids', type: 'nullableString' },
    },
  }),
  heroSettings: new TursoTable<HeroSettingsRecord>({
    table: 'hero_settings',
    prefix: 'hero',
    fields: {
      badgeText: { column: 'badge_text', type: 'string' },
      headline: { column: 'headline', type: 'string' },
      subheadline: { column: 'subheadline', type: 'string' },
      ctaPrimaryText: { column: 'cta_primary_text', type: 'string' },
      ctaSecondaryText: { column: 'cta_secondary_text', type: 'string' },
      heroImagesJson: { column: 'hero_images_json', type: 'string' },
      trophyImageUrl: { column: 'trophy_image_url', type: 'nullableString' },
      trophyCaption: { column: 'trophy_caption', type: 'string' },
    },
  }),
  adminEmails: new TursoTable<AdminEmailRecord>({
    table: 'admin_emails',
    prefix: 'adm_email',
    fields: {
      email: { column: 'email', type: 'string' },
    },
  }),
  adminAccounts: new TursoTable<AdminAccountRecord>({
    table: 'admin_accounts',
    prefix: 'adm_acc',
    fields: {
      username: { column: 'username', type: 'string' },
      passwordHash: { column: 'password_hash', type: 'string' },
      passwordSalt: { column: 'password_salt', type: 'string' },
      sessionTokenHash: { column: 'session_token_hash', type: 'string' },
      sessionExpires: { column: 'session_expires', type: 'nullableString' },
    },
  }),
};
