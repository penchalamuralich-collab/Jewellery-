import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { getDb, hashPassword, hashToken, isValidImageUrl, safeSlug, verifyPassword } from './db.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const db = getDb();

app.use(express.json({ limit: '1mb' }));

interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  role: 'customer' | 'admin';
  created_at: string;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionTokenHash?: string;
}

function createSession(userId: number): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );
  return rawToken;
}

function getBearerUser(req: Request): { user: AuthUser; tokenHash: string } | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const rawToken = header.slice(7).trim();
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = hashToken(rawToken);

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.state, u.pincode, u.role, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (AuthUser & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      city: row.city,
      state: row.state,
      pincode: row.pincode,
      role: row.role,
      created_at: row.created_at,
    },
    tokenHash,
  };
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const auth = getBearerUser(req);
  if (auth) {
    req.user = auth.user;
    req.sessionTokenHash = auth.tokenHash;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = getBearerUser(req);
  if (!auth) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.user = auth.user;
  req.sessionTokenHash = auth.tokenHash;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = getBearerUser(req);
  if (!auth) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (auth.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.user = auth.user;
  req.sessionTokenHash = auth.tokenHash;
  next();
}

function formatProductRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    category_id: Number(row.category_id),
    category_name: String(row.category_name ?? ''),
    category_slug: String(row.category_slug ?? ''),
    name: String(row.name),
    sku: String(row.sku),
    price: Number(row.price),
    weight_grams: Number(row.weight_grams ?? 0),
    purity: String(row.purity ?? '22K BIS Hallmarked'),
    description: String(row.description ?? ''),
    craftsmanship: String(row.craftsmanship ?? ''),
    image_url: String(row.image_url ?? ''),
    stock: Number(row.stock ?? 0),
    is_new_arrival: Number(row.is_new_arrival ?? 0),
    is_best_seller: Number(row.is_best_seller ?? 0),
    created_at: String(row.created_at ?? ''),
  };
}

function getOrderWithItems(orderRow: Record<string, unknown>) {
  const items = db
    .prepare(
      'SELECT id, order_id, product_id, product_name, product_image, unit_price, quantity FROM order_items WHERE order_id = ?'
    )
    .all(Number(orderRow.id));
  return {
    id: Number(orderRow.id),
    order_number: String(orderRow.order_number),
    user_id: orderRow.user_id === null ? null : Number(orderRow.user_id),
    customer_name: String(orderRow.customer_name),
    customer_email: String(orderRow.customer_email),
    customer_phone: String(orderRow.customer_phone),
    shipping_address: String(orderRow.shipping_address),
    shipping_city: String(orderRow.shipping_city),
    shipping_state: String(orderRow.shipping_state),
    shipping_pincode: String(orderRow.shipping_pincode),
    payment_method: String(orderRow.payment_method),
    subtotal: Number(orderRow.subtotal),
    discount_amount: Number(orderRow.discount_amount),
    shipping_fee: Number(orderRow.shipping_fee),
    total_amount: Number(orderRow.total_amount),
    coupon_code: orderRow.coupon_code ? String(orderRow.coupon_code) : null,
    status: String(orderRow.status),
    created_at: String(orderRow.created_at),
    items,
  };
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function timingsafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// =========================================================
// AUTH ROUTES
// =========================================================

app.get('/api/auth/admin-status', (_req, res) => {
  const adminCount = Number(
    (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number }).c
  );
  const envPasscodeSet = getEnvAdminPasscode().length > 0;
  res.json({
    configured: adminCount > 0 || envPasscodeSet,
    envPasscodeSet,
  });
});

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const phone = String(req.body?.phone ?? '').trim();

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare(
      "INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'customer')"
    )
    .run(name, email, passwordHash, phone);

  const userId = Number(result.lastInsertRowid);
  const token = createSession(userId);
  const user = db
    .prepare(
      'SELECT id, name, email, phone, address, city, state, pincode, role, created_at FROM users WHERE id = ?'
    )
    .get(userId);

  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT id, name, email, password_hash, phone, address, city, state, pincode, role, created_at FROM users WHERE email = ?'
    )
    .get(email) as (AuthUser & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = createSession(row.id);
  const { password_hash: _ignored, ...safeUser } = row;
  res.json({ token, user: safeUser });
});

app.post('/api/auth/claim-admin', (req, res) => {
  const envPasscodeSet = getEnvAdminPasscode().length > 0;
  if (envPasscodeSet) {
    res.status(409).json({ error: 'Admin access is already configured via server environment.' });
    return;
  }

  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    res.status(400).json({
      error: 'Provide a valid name, email address, and an admin password of at least 8 characters.',
    });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const adminCount = Number(
      (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number }).c
    );
    if (adminCount > 0) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'An administrator account has already been claimed.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as
      | { id: number }
      | undefined;
    const passwordHash = hashPassword(password);
    let userId: number;

    if (existing) {
      db.prepare("UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE id = ?").run(
        name,
        passwordHash,
        existing.id
      );
      userId = existing.id;
    } else {
      const insert = db
        .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
        .run(name, email, passwordHash);
      userId = Number(insert.lastInsertRowid);
    }

    db.exec('COMMIT');

    const token = createSession(userId);
    const user = db
      .prepare(
        'SELECT id, name, email, phone, address, city, state, pincode, role, created_at FROM users WHERE id = ?'
      )
      .get(userId);
    res.status(201).json({ token, user });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    console.error('Claim admin error:', err);
    res.status(500).json({ error: 'Could not configure admin account.' });
  }
});

app.post('/api/auth/admin-passcode-login', (req, res) => {
  const envPasscode = getEnvAdminPasscode();
  const provided = String(req.body?.passcode ?? '').trim();

  if (!envPasscode) {
    res.status(400).json({ error: 'Server ADMIN_PASSCODE is not configured.' });
    return;
  }
  if (!provided || !timingsafeEqualStr(provided, envPasscode)) {
    res.status(401).json({ error: 'Incorrect administrator passcode.' });
    return;
  }

  let adminRow = db
    .prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1")
    .get() as { id: number } | undefined;

  if (!adminRow) {
    const tempHash = hashPassword(crypto.randomBytes(24).toString('hex'));
    const insert = db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
      .run('Store Administrator', 'admin@kanchana.local', tempHash);
    adminRow = { id: Number(insert.lastInsertRowid) };
  }

  const token = createSession(adminRow.id);
  const user = db
    .prepare(
      'SELECT id, name, email, phone, address, city, state, pincode, role, created_at FROM users WHERE id = ?'
    )
    .get(adminRow.id);
  res.json({ token, user });
});

app.post('/api/auth/logout', optionalAuth, (req: AuthedRequest, res) => {
  if (req.sessionTokenHash) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const name = String(req.body?.name ?? '').trim();
  const phone = String(req.body?.phone ?? '').trim();
  const address = String(req.body?.address ?? '').trim();
  const city = String(req.body?.city ?? '').trim();
  const state = String(req.body?.state ?? '').trim();
  const pincode = String(req.body?.pincode ?? '').trim();

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }

  db.prepare(
    'UPDATE users SET name = ?, phone = ?, address = ?, city = ?, state = ?, pincode = ? WHERE id = ?'
  ).run(name, phone, address, city, state, pincode, userId);

  const user = db
    .prepare(
      'SELECT id, name, email, phone, address, city, state, pincode, role, created_at FROM users WHERE id = ?'
    )
    .get(userId);
  res.json({ user });
});

app.put('/api/auth/password', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }

  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as {
    password_hash: string;
  };
  if (!verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hashPassword(newPassword),
    userId
  );
  res.json({ ok: true });
});

// =========================================================
// PUBLIC CATALOG ROUTES
// =========================================================

app.get('/api/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url,
              COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all();
  res.json({ categories: rows });
});

app.get('/api/products', (req, res) => {
  const category = String(req.query.category ?? '').trim();
  const search = String(req.query.search ?? '').trim();
  const filter = String(req.query.filter ?? '').trim();
  const sort = String(req.query.sort ?? 'featured').trim();

  const where: string[] = [];
  const params: unknown[] = [];

  if (category && category !== 'all') {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (search) {
    where.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (filter === 'new') {
    where.push('p.is_new_arrival = 1');
  } else if (filter === 'best') {
    where.push('p.is_best_seller = 1');
  }

  let orderBy = 'p.is_best_seller DESC, p.is_new_arrival DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY ${orderBy}
  `;

  const rows = db.prepare(sql).all(...params);
  res.json({ products: rows.map(formatProductRow) });
});

app.get('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .get(id);

  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const related = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = ? AND p.id != ?
       LIMIT 3`
    )
    .all(Number(row.category_id), id);

  res.json({
    product: formatProductRow(row),
    related: related.map(formatProductRow),
  });
});

// =========================================================
// WISHLIST ROUTES (Auth Required)
// =========================================================

app.get('/api/wishlist', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT w.id as wid, w.product_id, w.created_at as wcreated,
              p.*, c.name as category_name, c.slug as category_slug
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ?
       ORDER BY w.id DESC`
    )
    .all(req.user!.id);

  res.json({
    items: rows.map((r) => ({
      id: Number(r.wid),
      product_id: Number(r.product_id),
      created_at: String(r.wcreated),
      product: formatProductRow(r),
    })),
  });
});

app.post('/api/wishlist', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.body?.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Valid product ID is required.' });
    return;
  }

  const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  db.prepare(
    'INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)'
  ).run(req.user!.id, productId);

  res.status(201).json({ ok: true });
});

app.delete('/api/wishlist/:productId', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.params.productId);
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(
    req.user!.id,
    productId
  );
  res.json({ ok: true });
});

// =========================================================
// CART ROUTES (Auth Required for DB Persistence)
// =========================================================

app.get('/api/cart', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT ci.id as cid, ci.product_id, ci.quantity,
              p.*, c.name as category_name, c.slug as category_slug
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ?
       ORDER BY ci.id DESC`
    )
    .all(req.user!.id);

  res.json({
    items: rows.map((r) => ({
      id: Number(r.cid),
      product_id: Number(r.product_id),
      quantity: Number(r.quantity),
      product: formatProductRow(r),
    })),
  });
});

app.post('/api/cart', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Math.max(1, Math.min(20, Number(req.body?.quantity ?? 1)));

  const prod = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(productId) as
    | { id: number; stock: number }
    | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (prod.stock <= 0) {
    res.status(400).json({ error: 'This item is currently out of stock.' });
    return;
  }

  const existing = db
    .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
    .get(req.user!.id, productId) as { quantity: number } | undefined;

  if (existing) {
    const nextQty = Math.min(prod.stock, existing.quantity + quantity);
    db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
      nextQty,
      req.user!.id,
      productId
    );
  } else {
    db.prepare(
      'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)'
    ).run(req.user!.id, productId, Math.min(prod.stock, quantity));
  }

  res.status(201).json({ ok: true });
});

app.put('/api/cart/:productId', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.params.productId);
  const quantity = Number(req.body?.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(
      req.user!.id,
      productId
    );
    res.json({ ok: true });
    return;
  }

  const prod = db.prepare('SELECT stock FROM products WHERE id = ?').get(productId) as
    | { stock: number }
    | undefined;
  const safeQty = prod ? Math.min(Math.max(1, prod.stock), quantity) : quantity;

  db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
    safeQty,
    req.user!.id,
    productId
  );
  res.json({ ok: true, quantity: safeQty });
});

app.delete('/api/cart/:productId', requireAuth, (req: AuthedRequest, res) => {
  const productId = Number(req.params.productId);
  db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(
    req.user!.id,
    productId
  );
  res.json({ ok: true });
});

app.post('/api/cart/sync', requireAuth, (req: AuthedRequest, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  for (const item of items) {
    const productId = Number(item?.product_id);
    const quantity = Math.max(1, Math.min(20, Number(item?.quantity ?? 1)));
    const prod = db.prepare('SELECT stock FROM products WHERE id = ?').get(productId) as
      | { stock: number }
      | undefined;
    if (!prod || prod.stock <= 0) continue;

    const existing = db
      .prepare('SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
      .get(req.user!.id, productId) as { quantity: number } | undefined;
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
        Math.min(prod.stock, Math.max(existing.quantity, quantity)),
        req.user!.id,
        productId
      );
    } else {
      db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(
        req.user!.id,
        productId,
        Math.min(prod.stock, quantity)
      );
    }
  }
  res.json({ ok: true });
});

// =========================================================
// QUIZ & COUPON ROUTES
// =========================================================

app.get('/api/quiz/questions', (_req, res) => {
  const rows = db
    .prepare('SELECT id, topic, question, options_json FROM quiz_questions ORDER BY id ASC')
    .all();

  res.json({
    questions: rows.map((r) => ({
      id: Number(r.id),
      topic: String(r.topic),
      question: String(r.question),
      options: JSON.parse(String(r.options_json)) as string[],
    })),
  });
});

app.post('/api/quiz/submit', optionalAuth, (req: AuthedRequest, res) => {
  const answers = req.body?.answers;
  if (!answers || typeof answers !== 'object') {
    res.status(400).json({ error: 'Quiz answers are required.' });
    return;
  }

  const questions = db
    .prepare('SELECT id, correct_index, explanation FROM quiz_questions ORDER BY id ASC')
    .all() as Array<{ id: number; correct_index: number; explanation: string }>;

  let score = 0;
  const details = questions.map((q) => {
    const rawSelected = (answers as Record<string, unknown>)[String(q.id)];
    const selectedIndex = typeof rawSelected === 'number' ? rawSelected : -1;
    const isCorrect = selectedIndex === Number(q.correct_index);
    if (isCorrect) score += 1;
    return {
      question_id: q.id,
      selected_index: selectedIndex,
      correct_index: Number(q.correct_index),
      explanation: q.explanation,
      is_correct: isCorrect,
    };
  });

  const total = questions.length;
  let discountPercent = 5;
  let prefix = 'HERITAGE5';
  let minOrder = 25000;

  if (score >= 8) {
    discountPercent = 20;
    prefix = 'KANCHI20';
    minOrder = 50000;
  } else if (score >= 6) {
    discountPercent = 15;
    prefix = 'TEMPLE15';
    minOrder = 40000;
  } else if (score >= 4) {
    discountPercent = 10;
    prefix = 'BRIDAL10';
    minOrder = 30000;
  }

  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const code = `${prefix}-${suffix}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO coupons (code, discount_percent, min_order_amount, is_used, user_id, source, expires_at)
     VALUES (?, ?, ?, 0, ?, 'quiz', ?)`
  ).run(code, discountPercent, minOrder, req.user ? req.user.id : null, expiresAt);

  const quizInsert = db
    .prepare(
      `INSERT INTO quiz_results (user_id, score, total_questions, coupon_code, discount_percent)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(req.user ? req.user.id : null, score, total, code, discountPercent);

  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);

  res.status(201).json({
    id: Number(quizInsert.lastInsertRowid),
    score,
    total_questions: total,
    coupon_code: code,
    discount_percent: discountPercent,
    details,
    coupon,
  });
});

app.get('/api/coupons/my', requireAuth, (req: AuthedRequest, res) => {
  const coupons = db
    .prepare('SELECT * FROM coupons WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id);
  const results = db
    .prepare('SELECT * FROM quiz_results WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id);
  res.json({ coupons, results });
});

app.post('/api/coupons/validate', optionalAuth, (req: AuthedRequest, res) => {
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal ?? 0);

  if (!code) {
    res.status(400).json({ error: 'Please enter a coupon code.' });
    return;
  }

  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code) as
    | {
        id: number;
        code: string;
        discount_percent: number;
        min_order_amount: number;
        is_used: number;
        user_id: number | null;
        expires_at: string;
      }
    | undefined;

  if (!coupon) {
    res.status(404).json({ error: 'Coupon code not found.' });
    return;
  }
  if (coupon.is_used) {
    res.status(400).json({ error: 'This coupon has already been redeemed.' });
    return;
  }
  if (new Date(coupon.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'This coupon has expired.' });
    return;
  }
  if (coupon.user_id !== null && (!req.user || req.user.id !== coupon.user_id)) {
    res.status(403).json({ error: 'This coupon is registered to another customer account.' });
    return;
  }
  if (subtotal < coupon.min_order_amount) {
    res.status(400).json({
      error: `Minimum order of ₹${coupon.min_order_amount.toLocaleString('en-IN')} required for this coupon.`,
    });
    return;
  }

  const discountAmount = Math.round((subtotal * coupon.discount_percent) / 100);
  res.json({
    valid: true,
    coupon: {
      code: coupon.code,
      discount_percent: coupon.discount_percent,
      min_order_amount: coupon.min_order_amount,
    },
    discount_amount: discountAmount,
  });
});

// =========================================================
// ORDER & CHECKOUT ROUTES
// =========================================================

app.get('/api/orders/my', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id);
  res.json({ orders: rows.map(getOrderWithItems) });
});

app.post('/api/orders', optionalAuth, (req: AuthedRequest, res) => {
  const customerName = String(req.body?.customer_name ?? '').trim();
  const customerEmail = String(req.body?.customer_email ?? '').trim().toLowerCase();
  const customerPhone = String(req.body?.customer_phone ?? '').trim();
  const shippingAddress = String(req.body?.shipping_address ?? '').trim();
  const shippingCity = String(req.body?.shipping_city ?? '').trim();
  const shippingState = String(req.body?.shipping_state ?? '').trim();
  const shippingPincode = String(req.body?.shipping_pincode ?? '').trim();
  const paymentMethod = String(req.body?.payment_method ?? 'Cash on Delivery').trim();
  const couponCode = String(req.body?.coupon_code ?? '').trim().toUpperCase();
  const submittedItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !shippingCity || !shippingState || !shippingPincode) {
    res.status(400).json({ error: 'Please complete all delivery and contact fields.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  const allowedPayments = ['Cash on Delivery', 'UPI Transfer', 'Bank Card'];
  if (!allowedPayments.includes(paymentMethod)) {
    res.status(400).json({ error: 'Unsupported payment method.' });
    return;
  }

  let lineRequests: Array<{ product_id: number; quantity: number }> = [];
  if (req.user) {
    const dbCart = db
      .prepare('SELECT product_id, quantity FROM cart_items WHERE user_id = ?')
      .all(req.user.id) as Array<{ product_id: number; quantity: number }>;
    if (dbCart.length > 0) {
      lineRequests = dbCart;
    }
  }
  if (lineRequests.length === 0 && submittedItems.length > 0) {
    lineRequests = submittedItems.map((i: { product_id?: unknown; quantity?: unknown }) => ({
      product_id: Number(i?.product_id),
      quantity: Math.max(1, Math.min(20, Math.floor(Number(i?.quantity ?? 1)))),
    }));
  }

  if (lineRequests.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');

    const verifiedItems: Array<{
      product_id: number;
      product_name: string;
      product_image: string;
      unit_price: number;
      quantity: number;
    }> = [];
    let subtotal = 0;

    for (const reqItem of lineRequests) {
      const prod = db
        .prepare('SELECT id, name, image_url, price, stock FROM products WHERE id = ?')
        .get(reqItem.product_id) as
        | { id: number; name: string; image_url: string; price: number; stock: number }
        | undefined;
      if (!prod) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'One or more products in your bag are no longer available.' });
        return;
      }
      if (prod.stock < reqItem.quantity) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: `Only ${prod.stock} left in stock for ${prod.name}.` });
        return;
      }
      subtotal += prod.price * reqItem.quantity;
      verifiedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        product_image: prod.image_url,
        unit_price: prod.price,
        quantity: reqItem.quantity,
      });
    }

    let discountAmount = 0;
    let appliedCoupon: string | null = null;

    if (couponCode) {
      const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(couponCode) as
        | {
            id: number;
            code: string;
            discount_percent: number;
            min_order_amount: number;
            is_used: number;
            user_id: number | null;
            expires_at: string;
          }
        | undefined;

      if (!coupon || coupon.is_used || new Date(coupon.expires_at).getTime() < Date.now()) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'The applied coupon is invalid or expired.' });
        return;
      }
      if (coupon.user_id !== null && (!req.user || req.user.id !== coupon.user_id)) {
        db.exec('ROLLBACK');
        res.status(403).json({ error: 'This coupon belongs to a different account.' });
        return;
      }
      if (subtotal < coupon.min_order_amount) {
        db.exec('ROLLBACK');
        res.status(400).json({
          error: `Coupon requires a minimum subtotal of ₹${coupon.min_order_amount.toLocaleString('en-IN')}.`,
        });
        return;
      }
      discountAmount = Math.round((subtotal * coupon.discount_percent) / 100);
      appliedCoupon = coupon.code;
      db.prepare('UPDATE coupons SET is_used = 1 WHERE id = ?').run(coupon.id);
    }

    const shippingFee = subtotal >= 50000 ? 0 : 750;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const orderNumber = `KJ-${1000 + Math.floor(Math.random() * 9000)}-${crypto
      .randomBytes(1)
      .toString('hex')
      .toUpperCase()}`;

    const orderInsert = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address, shipping_city, shipping_state, shipping_pincode,
          payment_method, subtotal, discount_amount, shipping_fee, total_amount,
          coupon_code, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`
      )
      .run(
        orderNumber,
        req.user ? req.user.id : null,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        shippingCity,
        shippingState,
        shippingPincode,
        paymentMethod,
        subtotal,
        discountAmount,
        shippingFee,
        totalAmount,
        appliedCoupon
      );

    const orderId = Number(orderInsert.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const decStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of verifiedItems) {
      insertItem.run(
        orderId,
        item.product_id,
        item.product_name,
        item.product_image,
        item.unit_price,
        item.quantity
      );
      decStock.run(item.quantity, item.product_id);
    }

    if (req.user) {
      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    }

    db.exec('COMMIT');

    const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)!;
    res.status(201).json({ order: getOrderWithItems(created) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Unable to place order right now. Please try again.' });
  }
});

// =========================================================
// ADMIN ROUTES (Admin Role Required)
// =========================================================

app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const revRow = db
    .prepare("SELECT COALESCE(SUM(total_amount), 0) as rev, COUNT(*) as cnt FROM orders WHERE status != 'Cancelled'")
    .get() as { rev: number; cnt: number };
  const custRow = db
    .prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'")
    .get() as { c: number };
  const prodRow = db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number };
  const catRow = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
  const coupRow = db
    .prepare('SELECT COUNT(*) as c FROM coupons WHERE is_used = 0')
    .get() as { c: number };

  res.json({
    stats: {
      totalRevenue: Number(revRow.rev),
      totalOrders: Number(revRow.cnt),
      totalCustomers: Number(custRow.c),
      totalProducts: Number(prodRow.c),
      totalCategories: Number(catRow.c),
      activeCoupons: Number(coupRow.c),
    },
  });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.state, u.pincode, u.role, u.created_at,
              COUNT(DISTINCT o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent,
              COUNT(DISTINCT q.id) as quiz_count
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       LEFT JOIN quiz_results q ON q.user_id = u.id
       GROUP BY u.id
       ORDER BY u.id DESC`
    )
    .all();
  res.json({ customers: rows });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  res.json({ orders: rows.map(getOrderWithItems) });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status ?? '').trim();
  const allowed = ['Confirmed', 'Preparing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)!;
  res.json({ order: getOrderWithItems(row) });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, u.name as user_name, u.email as user_email
       FROM coupons c
       LEFT JOIN users u ON u.id = c.user_id
       ORDER BY c.id DESC`
    )
    .all();
  res.json({ coupons: rows });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const imageUrl = String(req.body?.image_url ?? '/src/assets/images/cat_temple_haram_1798039062592.jpg').trim();

  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid HTTP(S) or studio image path.' });
    return;
  }

  const slug = safeSlug(name);
  try {
    const result = db
      .prepare('INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)')
      .run(name, slug, description, imageUrl);
    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ category: cat });
  } catch {
    res.status(409).json({ error: 'A category with this name already exists.' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const imageUrl = String(req.body?.image_url ?? '').trim();

  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  if (imageUrl && !isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }

  const slug = safeSlug(name);
  try {
    if (imageUrl) {
      db.prepare('UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ? WHERE id = ?').run(
        name, slug, description, imageUrl, id
      );
    } else {
      db.prepare('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?').run(
        name, slug, description, id
      );
    }
    const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category: cat });
  } catch {
    res.status(409).json({ error: 'Category name already exists.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const prodCount = Number(
    (db.prepare('SELECT COUNT(*) as c FROM products WHERE category_id = ?').get(id) as { c: number }).c
  );
  if (prodCount > 0) {
    res.status(400).json({
      error: `Cannot delete category while ${prodCount} product(s) remain inside it.`,
    });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const categoryId = Number(req.body?.category_id);
  const name = String(req.body?.name ?? '').trim();
  const sku = String(req.body?.sku ?? `KJ-${crypto.randomBytes(2).toString('hex').toUpperCase()}`).trim().toUpperCase();
  const price = Math.round(Number(req.body?.price));
  const weightGrams = Math.max(0, Number(req.body?.weight_grams ?? 20));
  const purity = String(req.body?.purity ?? '22K BIS Hallmarked').trim();
  const description = String(req.body?.description ?? '').trim();
  const craftsmanship = String(req.body?.craftsmanship ?? 'Handcrafted South Indian goldsmithing.').trim();
  const imageUrl = String(req.body?.image_url ?? '/src/assets/images/cat_temple_haram_1798039062592.jpg').trim();
  const stock = Math.max(0, Math.floor(Number(req.body?.stock ?? 5)));
  const isNew = req.body?.is_new_arrival ? 1 : 0;
  const isBest = req.body?.is_best_seller ? 1 : 0;

  if (!name || !description || !Number.isFinite(price) || price <= 0 || !Number.isInteger(categoryId)) {
    res.status(400).json({ error: 'Name, category, positive price, and description are required.' });
    return;
  }
  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid HTTP(S) or studio image path.' });
    return;
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO products (
          category_id, name, sku, price, weight_grams, purity, description, craftsmanship,
          image_url, stock, is_new_arrival, is_best_seller
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(categoryId, name, sku, price, weightGrams, purity, description, craftsmanship, imageUrl, stock, isNew, isBest);

    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
      )
      .get(Number(result.lastInsertRowid))!;
    res.status(201).json({ product: formatProductRow(row) });
  } catch {
    res.status(409).json({ error: 'Product SKU already exists or category is invalid.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const categoryId = Number(req.body?.category_id);
  const name = String(req.body?.name ?? '').trim();
  const sku = String(req.body?.sku ?? '').trim().toUpperCase();
  const price = Math.round(Number(req.body?.price));
  const weightGrams = Math.max(0, Number(req.body?.weight_grams ?? 0));
  const purity = String(req.body?.purity ?? '22K BIS Hallmarked').trim();
  const description = String(req.body?.description ?? '').trim();
  const craftsmanship = String(req.body?.craftsmanship ?? '').trim();
  const imageUrl = String(req.body?.image_url ?? '').trim();
  const stock = Math.max(0, Math.floor(Number(req.body?.stock ?? 0)));
  const isNew = req.body?.is_new_arrival ? 1 : 0;
  const isBest = req.body?.is_best_seller ? 1 : 0;

  if (!name || !sku || !description || !Number.isFinite(price) || price <= 0 || !Number.isInteger(categoryId)) {
    res.status(400).json({ error: 'Please complete all required product fields.' });
    return;
  }
  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid HTTP(S) or studio image path.' });
    return;
  }

  try {
    const result = db
      .prepare(
        `UPDATE products SET
          category_id = ?, name = ?, sku = ?, price = ?, weight_grams = ?, purity = ?,
          description = ?, craftsmanship = ?, image_url = ?, stock = ?,
          is_new_arrival = ?, is_best_seller = ?
         WHERE id = ?`
      )
      .run(
        categoryId, name, sku, price, weightGrams, purity,
        description, craftsmanship, imageUrl, stock, isNew, isBest, id
      );
    if (result.changes === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
      )
      .get(id)!;
    res.json({ product: formatProductRow(row) });
  } catch {
    res.status(409).json({ error: 'Could not update product — SKU may already be in use.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

// =========================================================
// VITE DEV MIDDLEWARE / STATIC PRODUCTION SERVING
// =========================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kanchana Jewels server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
