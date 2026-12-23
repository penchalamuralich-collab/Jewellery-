import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'jewellery.db');

const IMG = {
  hero: '/src/assets/images/hero_bridal_jewellery_1798039064669.jpg',
  haram: '/src/assets/images/cat_temple_haram_1798039062592.jpg',
  choker: '/src/assets/images/cat_bridal_choker_1798039066852.jpg',
  bangles: '/src/assets/images/cat_gold_bangles_1798039066010.jpg',
  jhumka: '/src/assets/images/cat_jhumka_earrings_1798039066201.jpg',
  vaddanam: '/src/assets/images/cat_vaddanam_tikka_1798039066151.jpg',
};

let dbInstance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  initSchema(db);
  seedData(db);

  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      pincode TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      price INTEGER NOT NULL,
      weight_grams REAL NOT NULL DEFAULT 0,
      purity TEXT NOT NULL DEFAULT '22K BIS Hallmarked',
      description TEXT NOT NULL,
      craftsmanship TEXT NOT NULL DEFAULT 'Handcrafted temple Nakshi work',
      image_url TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 5,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      question TEXT NOT NULL UNIQUE,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      discount_percent INTEGER NOT NULL,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      is_used INTEGER NOT NULL DEFAULT 0,
      user_id INTEGER,
      source TEXT NOT NULL DEFAULT 'quiz',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      coupon_code TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_state TEXT NOT NULL,
      shipping_pincode TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );
  `);
}

function seedData(db: DatabaseSync) {
  const catCount = Number((db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c);
  if (catCount === 0) {
    const categories = [
      ['Necklaces', 'necklaces', 'Short and mid-length heritage necklaces framed for Kanchipuram silk drapes.', IMG.choker],
      ['Haram', 'haram', 'Long ceremonial Kasu Mala and Mango Haram crafted in 22K antique gold.', IMG.haram],
      ['Chokers', 'chokers', 'Collar-hugging Kemp ruby, emerald, and uncut stone bridal chokers.', IMG.choker],
      ['Temple Jewellery', 'temple-jewellery', 'Sacred Lakshmi, peacock, and architectural Nakshi motifs from Tamil Nadu.', IMG.haram],
      ['Bangles', 'bangles', 'Hand-sculpted bridal kadas, screw bangles, and heirloom ruby-studded stacks.', IMG.bangles],
      ['Earrings', 'earrings', 'Bell-shaped jhumkas, chandbalis, and mattil ear chains with pearl drops.', IMG.jhumka],
      ['Vaddanam', 'vaddanam', 'Ceremonial waist belts sculpted to anchor the bridal muhurtham saree.', IMG.vaddanam],
      ['Maang Tikka', 'maang-tikka', 'Forehead nethi chutti and surya-chandra hair ornaments finished with pearls.', IMG.vaddanam],
      ['Bridal Sets', 'bridal-sets', 'Complete matched muhurtham suites uniting haram, choker, jhumkas, and belt.', IMG.hero],
    ];

    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)'
    );
    for (const row of categories) {
      insertCat.run(...row);
    }
  }

  const prodCount = Number((db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c);
  if (prodCount === 0) {
    const catRows = db.prepare('SELECT id, slug FROM categories').all() as Array<{ id: number; slug: string }>;
    const catMap = new Map<string, number>();
    for (const r of catRows) catMap.set(r.slug, r.id);

    const products = [
      // Necklaces (3)
      {
        slug: 'necklaces', sku: 'KJ-NCK-01', name: 'Madurai Kemp Ruby Necklace', price: 148500, weight: 28.4,
        image: IMG.choker, isNew: 1, isBest: 0, stock: 6,
        desc: 'Short collar necklace set with hand-cut crimson Kemp stones, delicate green emerald accents, and clustered antique gold beads.',
        craft: 'Traditional Madurai closed-setting stone craft over 22K matte gold.'
      },
      {
        slug: 'necklaces', sku: 'KJ-NCK-02', name: 'Chettinad Mullai Mottu Malai', price: 112000, weight: 21.6,
        image: IMG.haram, isNew: 0, isBest: 1, stock: 8,
        desc: 'Jasmine-bud gold strand echoing classic Chettinad bridal trousseaus, finished with a softly articulated central floral pendant.',
        craft: 'Hand-soldered hollow gold buds balanced for all-day ceremonial wear.'
      },
      {
        slug: 'necklaces', sku: 'KJ-NCK-03', name: 'Thanjavur Pearl Drop Attigai', price: 134000, weight: 25.0,
        image: IMG.choker, isNew: 0, isBest: 0, stock: 4,
        desc: 'Graceful contoured attigai necklace draped with tiny South Sea seed pearls and cabochon ruby lotus medallions.',
        craft: 'Hand-woven silk dori tie adjustable across necklines.'
      },
      // Haram (3)
      {
        slug: 'haram', sku: 'KJ-HRM-01', name: 'Ashtalakshmi Kasu Mala Haram', price: 286000, weight: 54.8,
        image: IMG.haram, isNew: 1, isBest: 1, stock: 5,
        desc: 'Long ceremonial coin necklace featuring overlapping stamped Lakshmi motifs bordered by Kemp rubies and suspended pearl drops.',
        craft: 'Coimbatore deep-die embossing paired with antique geru finish.'
      },
      {
        slug: 'haram', sku: 'KJ-HRM-02', name: 'Palakka Mango Bridal Haram', price: 245000, weight: 46.2,
        image: IMG.hero, isNew: 0, isBest: 1, stock: 3,
        desc: 'Classic paisley manga mala inspired by Travancore and Kanchipuram temple heritage with deep ruby centers.',
        craft: 'Multi-link articulated mango motifs that sit flat over silk pleats.'
      },
      {
        slug: 'haram', sku: 'KJ-HRM-03', name: 'Mayura Peacock Long Haram', price: 318000, weight: 61.5,
        image: IMG.haram, isNew: 1, isBest: 0, stock: 4,
        desc: 'Statement long haram centered on a sculpted dancing peacock pendant framed with hand-set rubies and natural pearls.',
        craft: 'Over 110 artisan hours of Nagercoil relief engraving.'
      },
      // Chokers (3)
      {
        slug: 'chokers', sku: 'KJ-CHK-01', name: 'Kemp Peacock Bridal Choker', price: 162000, weight: 31.2,
        image: IMG.choker, isNew: 1, isBest: 1, stock: 7,
        desc: 'Broad regal bridal choker presenting twin carved peacocks flanking a glowing oval Kemp ruby dome with ruby-emerald fringe.',
        craft: 'Hinged gold panels with soft rounded backing for gentle collarbone comfort.'
      },
      {
        slug: 'chokers', sku: 'KJ-CHK-02', name: 'Gajalakshmi Nakshi Collar Choker', price: 184500, weight: 35.6,
        image: IMG.choker, isNew: 0, isBest: 0, stock: 5,
        desc: 'Close-fitting bridal collar celebrating Goddess Lakshmi framed by floral scrollwork and delicate hanging gold ghungroos.',
        craft: 'High-relief hand-chiseled Nakshi work toned in heritage antique gold.'
      },
      {
        slug: 'chokers', sku: 'KJ-CHK-03', name: 'Kanchipuram Ruby Lattice Choker', price: 141000, weight: 27.1,
        image: IMG.hero, isNew: 0, isBest: 1, stock: 6,
        desc: 'Intricately woven lattice choker studded edge-to-edge with pigeon-blood cabochon rubies inspired by silk zari borders.',
        craft: 'Flexible gold wire hinge assembly with traditional back cord.'
      },
      // Temple Jewellery (3)
      {
        slug: 'temple-jewellery', sku: 'KJ-TMP-01', name: 'Brihadeeswara Lakshmi Pendant Chain', price: 218000, weight: 42.0,
        image: IMG.haram, isNew: 0, isBest: 1, stock: 5,
        desc: 'Architectural temple necklace inspired by Chola bronze reliefs, showcasing a seated Lakshmi centerpiece encircled by lotus petals.',
        craft: 'Authentic hand-tooled sheet gold finished with subtle aged patina.'
      },
      {
        slug: 'temple-jewellery', sku: 'KJ-TMP-02', name: 'Nagercoil Kemp Temple Mala', price: 264000, weight: 50.4,
        image: IMG.hero, isNew: 1, isBest: 0, stock: 3,
        desc: 'Multi-tiered sacred temple mala combining coin garlands, ruby flowerettes, and a bold dome-sculpted pendant.',
        craft: 'Signed by master temple karigars using traditional wax-free shaping.'
      },
      {
        slug: 'temple-jewellery', sku: 'KJ-TMP-03', name: 'Mayil Architectural Statement Necklace', price: 196000, weight: 37.8,
        image: IMG.choker, isNew: 0, isBest: 0, stock: 4,
        desc: 'Sculptural temple gopuram side arches paired with paired peacock crests and glowing emerald droplets.',
        craft: 'Double-burnished matte gold highlighting dimensional engraving.'
      },
      // Bangles (3)
      {
        slug: 'bangles', sku: 'KJ-BNG-01', name: 'Peacock Nakshi Bridal Kada Pair', price: 158000, weight: 30.5,
        image: IMG.bangles, isNew: 1, isBest: 1, stock: 9,
        desc: 'Hinged pair of wide temple kadas engraved with facing peacocks accented in deep ruby and emerald cabochons.',
        craft: 'Precision screw-pin clasp ensures secure sizing across wrist profiles.'
      },
      {
        slug: 'bangles', sku: 'KJ-BNG-02', name: 'Kemp Floral Stack Bangles (Set of 4)', price: 248000, weight: 48.0,
        image: IMG.bangles, isNew: 0, isBest: 1, stock: 5,
        desc: 'Matched quartet alternating sculpted peacock kadas with slim ruby-channelled floral bangles for a full bridal wrist stack.',
        craft: 'Smooth comfort-fit interior band prevents catching on silk threads.'
      },
      {
        slug: 'bangles', sku: 'KJ-BNG-03', name: 'Lakshmi Coin Heritage Bangles', price: 129000, weight: 24.8,
        image: IMG.bangles, isNew: 0, isBest: 0, stock: 7,
        desc: 'Everyday-to-ceremonial antique gold bangles stamped with sacred motifs and delicate beaded edges.',
        craft: 'Reinforced hollow-core structure for balanced strength and poise.'
      },
      // Earrings (3)
      {
        slug: 'earrings', sku: 'KJ-EAR-01', name: 'Lotus Dome Temple Jhumkas', price: 78500, weight: 15.2,
        image: IMG.jhumka, isNew: 1, isBest: 1, stock: 12,
        desc: 'Classic bell-shaped gold jhumkas crowned with ruby studs and delicately ringed by hand-wired natural white pearl clusters.',
        craft: 'Hollow-bell acoustic balance keeps weight light during long muhurthams.'
      },
      {
        slug: 'earrings', sku: 'KJ-EAR-02', name: 'Kemp Bridal Jhumka with Mattil', price: 96000, weight: 18.6,
        image: IMG.jhumka, isNew: 0, isBest: 1, stock: 8,
        desc: 'Grand bridal jhumkas sculpted with carved lotus bells and matching delicate ear-chain supports.',
        craft: 'Traditional Bombay-screw gold backs with cushioned support.'
      },
      {
        slug: 'earrings', sku: 'KJ-EAR-03', name: 'Meenakari Pearl Drop Jimikki', price: 69000, weight: 13.4,
        image: IMG.jhumka, isNew: 0, isBest: 0, stock: 10,
        desc: 'Two-tiered vintage gold jimikki drops tipped with single glowing ivory pearls and crimson cabochon tops.',
        craft: 'Fine granulation beading around every dome arch.'
      },
      // Vaddanam (3)
      {
        slug: 'vaddanam', sku: 'KJ-VDD-01', name: 'Gajalakshmi Temple Bridal Vaddanam', price: 298000, weight: 58.0,
        image: IMG.vaddanam, isNew: 1, isBest: 1, stock: 3,
        desc: 'Rigid sculpted waist belt featuring Goddess Lakshmi beneath an ornate temple arch flanked by ruby-studded floral scrollwork.',
        craft: 'Adjustable heavy-gauge link chain accommodates waist sizes 26" to 40".'
      },
      {
        slug: 'vaddanam', sku: 'KJ-VDD-02', name: 'Mayura Kemp Oddiyanam Belt', price: 325000, weight: 63.2,
        image: IMG.hero, isNew: 0, isBest: 0, stock: 2,
        desc: 'Heirloom bridal oddiyanam wrapping Kanchipuram pleats with continuous peacock reliefs and deep crimson stone stations.',
        craft: 'Articulated side wings curve comfortably to natural waist contours.'
      },
      {
        slug: 'vaddanam', sku: 'KJ-VDD-03', name: 'Compact Mango Motif Vaddanam', price: 242000, weight: 46.8,
        image: IMG.vaddanam, isNew: 0, isBest: 1, stock: 4,
        desc: 'Refined slim-profile waist belt suited for modern brides seeking traditional temple elegance without excessive weight.',
        craft: 'Detachable central pendant convertible for secondary ceremonial styling.'
      },
      // Maang Tikka (3)
      {
        slug: 'maang-tikka', sku: 'KJ-MTK-01', name: 'Lakshmi Pearl Nethi Chutti', price: 54000, weight: 10.4,
        image: IMG.vaddanam, isNew: 1, isBest: 1, stock: 11,
        desc: 'Forehead ornament depicting a miniature seated Lakshmi encircled by deep Kemp rubies and a luminous teardrop pearl.',
        craft: 'Supple flat gold chain with concealed comb hook for secure hair pinning.'
      },
      {
        slug: 'maang-tikka', sku: 'KJ-MTK-02', name: 'Kemp Floral Bridal Maang Tikka', price: 46500, weight: 9.0,
        image: IMG.vaddanam, isNew: 0, isBest: 0, stock: 9,
        desc: 'Dainty temple floral medallion edged with rice pearl fringe and balanced gold beading.',
        craft: 'Hand-polished edges ensure snag-free placement over bridal braids.'
      },
      {
        slug: 'maang-tikka', sku: 'KJ-MTK-03', name: 'Classic Papidi Billa Forehead Piece', price: 62000, weight: 12.1,
        image: IMG.choker, isNew: 0, isBest: 0, stock: 6,
        desc: 'Traditional Telugu bridal papidi billa showcasing ruby rosette petals and cascading micro-gold drops.',
        craft: 'Balanced center drop crafted to rest gracefully along the brow line.'
      },
      // Bridal Sets (3)
      {
        slug: 'bridal-sets', sku: 'KJ-BRD-01', name: 'Kanchipuram Royal Muhurtham Suite', price: 685000, weight: 132.0,
        image: IMG.hero, isNew: 1, isBest: 1, stock: 2,
        desc: 'Signature five-piece bridal trousseau uniting our Ashtalakshmi Kasu Haram, Kemp Bridal Choker, Lotus Jhumkas, and Vaddanam.',
        craft: 'Matched antique gold tone hand-finished simultaneously by one master workshop.'
      },
      {
        slug: 'bridal-sets', sku: 'KJ-BRD-02', name: 'Chettinad Heritage Bridal Ensemble', price: 540000, weight: 104.5,
        image: IMG.haram, isNew: 0, isBest: 1, stock: 3,
        desc: 'Harmonized three-piece bridal set pairing a long temple haram, ruby choker, and pearl-fringed bell jhumkas.',
        craft: 'Presented in an heirloom velvet-lined rosewood bridal trunk.'
      },
      {
        slug: 'bridal-sets', sku: 'KJ-BRD-03', name: 'Madurai Kemp Reception Set', price: 468000, weight: 90.0,
        image: IMG.vaddanam, isNew: 1, isBest: 0, stock: 3,
        desc: 'Coordinated vaddanam waist belt, matching nethi chutti maang tikka, and twin peacock kadas for reception styling.',
        craft: 'Each component carries an individual BIS 916 hallmark certificate.'
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, name, sku, price, weight_grams, purity, description, craftsmanship,
        image_url, stock, is_new_arrival, is_best_seller
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of products) {
      const catId = catMap.get(p.slug);
      if (!catId) continue;
      insertProd.run(
        catId, p.name, p.sku, p.price, p.weight, '22K BIS Hallmarked',
        p.desc, p.craft, p.image, p.stock, p.isNew, p.isBest
      );
    }
  }

  const quizCount = Number((db.prepare('SELECT COUNT(*) as c FROM quiz_questions').get() as { c: number }).c);
  if (quizCount === 0) {
    const questions = [
      {
        topic: 'Necklaces',
        question: 'What does the traditional South Indian necklace name "Kasu Mala" literally mean?',
        options: ['Coin garland', 'Lotus braid', 'Temple bell', 'Peacock crest'],
        correct: 0,
        explanation: 'In Tamil and Malayalam, "Kasu" means gold coin and "Mala" means garland — overlapping stamped coins traditionally depict Goddess Lakshmi.'
      },
      {
        topic: 'Waist Jewellery',
        question: 'Which ornate gold waist belt anchors the pleats of a South Indian bride’s Kanchipuram saree?',
        options: ['Jhumka', 'Vaddanam (Oddiyanam)', 'Attigai', 'Mattil'],
        correct: 1,
        explanation: 'Known as Vaddanam in Telugu and Oddiyanam in Tamil, this sculpted belt symbolizes prosperity and secures the ceremonial drape.'
      },
      {
        topic: 'Gemstones',
        question: 'What are the deep crimson cabochon stones traditionally set in antique South Indian temple jewellery?',
        options: ['Turquoise', 'Kemp rubies', 'Lapis lazuli', 'Citrine'],
        correct: 1,
        explanation: 'Kemp (meaning red in Tamil) stones are classic cabochon rubies deeply associated with Nagercoil and Madurai heritage craft.'
      },
      {
        topic: 'Craftsmanship',
        question: 'Which traditional goldsmithing technique creates bold high-relief deity and peacock figures?',
        options: ['Nakshi work', 'Enamel glazing', 'Wire braiding', 'Pave setting'],
        correct: 0,
        explanation: 'Nakshi refers to intricate hand-repoussé and chasing work that lifts dimensional temple sculptures from sheet gold.'
      },
      {
        topic: 'Hair Ornaments',
        question: 'What is the traditional South Indian bridal forehead ornament worn along the hair parting?',
        options: ['Nethi Chutti (Maang Tikka)', 'Jimikki', 'Kada', 'Manga Mala'],
        correct: 0,
        explanation: 'The Nethi Chutti (or Papidi Billa in Telugu) rests along the central parting and is often paired with Surya and Chandra clips.'
      },
      {
        topic: 'Purity Standards',
        question: 'Which BIS hallmark number certifies traditional 22-karat bridal gold jewellery in India?',
        options: ['750', '825', '916', '999'],
        correct: 2,
        explanation: '22K gold contains 91.6% pure gold, alloyed for strength to hold delicate stones and temple carvings, stamped as BIS 916.'
      },
      {
        topic: 'Haram Styles',
        question: 'Which iconic long necklace features repeating stylized paisley motifs symbolizing fertility?',
        options: ['Manga Mala (Mango Haram)', 'Choker Attigai', 'Vanki', 'Payal'],
        correct: 0,
        explanation: 'The Manga Mala or Mango Haram arranges curved mango motifs along a long necklace worn over bridal silk sarees.'
      },
      {
        topic: 'Earrings',
        question: 'What decorative gold chain connects heavy bridal jhumkas to the hair to distribute weight?',
        options: ['Kasu', 'Mattil (Champaswaralu)', 'Oddiyanam', 'Thali'],
        correct: 1,
        explanation: 'Mattil (Tamil) or Champaswaralu (Telugu) are pearl or gold chains hooking jhumkas softly into the bride’s hair.'
      },
    ];

    const insertQ = db.prepare(
      'INSERT INTO quiz_questions (topic, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?)'
    );
    for (const q of questions) {
      insertQ.run(q.topic, q.question, JSON.stringify(q.options), q.correct, q.explanation);
    }
  }
}

export function isValidImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function safeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
