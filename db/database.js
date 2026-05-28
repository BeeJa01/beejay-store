const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDb() {
  const client = await pool.connect();
  try {
    // Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        price NUMERIC(10,2) NOT NULL,
        stock INTEGER DEFAULT 0,
        category TEXT,
        image TEXT,
        badge TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        total NUMERIC(10,2) NOT NULL,
        status TEXT DEFAULT 'confirmed',
        shipping_address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id),
        product_id INTEGER NOT NULL REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price NUMERIC(10,2) NOT NULL
      );
    `);

    // Seed products if empty
    const { rows } = await client.query('SELECT COUNT(*) as count FROM products');
    if (parseInt(rows[0].count) === 0) {
      const products = [
        ['Wireless Noise-Cancelling Headphones', 'Premium over-ear headphones with 40-hour battery life, adaptive noise cancellation, and studio-quality sound. Perfect for work or travel.', 299.99, 45, 'Electronics', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80', 'Best Seller'],
        ['Minimal Leather Watch', 'Handcrafted Italian leather strap with a Swiss quartz movement. Sapphire crystal glass, water resistant to 50m.', 189.00, 30, 'Accessories', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80', 'New'],
        ['Mechanical Keyboard TKL', 'Tenkeyless mechanical keyboard with Cherry MX switches, PBT keycaps, hot-swap sockets, and per-key RGB lighting.', 149.99, 60, 'Electronics', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80', null],
        ['Matte Black Sunglasses', 'Polarized lenses with UV400 protection. Lightweight titanium frames. Includes premium hard case.', 89.00, 75, 'Accessories', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80', null],
        ['Portable Espresso Maker', 'Brew barista-quality espresso anywhere. 18-bar pressure, compatible with Nespresso pods. Built-in 80ml water tank.', 79.99, 50, 'Kitchen', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80', 'Hot'],
        ['Merino Wool Crew Neck', 'Ethically sourced superfine merino wool. Temperature-regulating, odour-resistant, machine washable. Available in 8 colours.', 120.00, 90, 'Clothing', 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&q=80', null],
        ['Ultralight Backpack 20L', 'Made from recycled Dyneema composite fabric. Weighs only 280g. Waterproof, tear-resistant, lifetime warranty.', 165.00, 35, 'Outdoors', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80', 'Eco'],
        ['Smart LED Desk Lamp', 'Wireless charging base, adjustable colour temperature 2700K-6500K, gesture control, and app connectivity.', 95.00, 55, 'Electronics', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80', null],
        ['Ceramic Pour-Over Set', 'Hand-thrown ceramic dripper and carafe set. Dishwasher safe. Brews 600ml. Includes 40 filters.', 58.00, 40, 'Kitchen', 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&q=80', null],
        ['Running Shoes Pro', 'Carbon-plate midsole with responsive foam. Engineered mesh upper for breathability. Drop: 8mm. Weight: 220g.', 210.00, 70, 'Sports', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80', 'New'],
        ['Wireless Charging Pad', 'Qi-certified 15W fast wireless charger. Compatible with all Qi-enabled devices. Includes 1.5m braided cable.', 39.99, 120, 'Electronics', 'https://images.unsplash.com/photo-1586816879360-004f5b0c51e3?w=600&q=80', null],
        ['Linen Throw Blanket', 'Stonewashed pure linen. 150x200cm. Gets softer with every wash. OEKO-TEX certified, natural dyes only.', 85.00, 45, 'Home', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80', null],
      ];

      for (const p of products) {
        await client.query(
          'INSERT INTO products (name, description, price, stock, category, image, badge) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          p
        );
      }
      console.log('✅ Database seeded with 12 products');
    }

    console.log('✅ Database ready');
  } finally {
    client.release();
  }
}

module.exports = { pool, initDb };
