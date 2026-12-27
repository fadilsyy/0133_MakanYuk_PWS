const db = require('../models');

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database connected successfully');

    // Hindari { alter: true } karena kolom ENUM PostgreSQL rawan bentrok saat sync berulang
    await db.sequelize.sync();
    await db.sequelize.query(
      'CREATE OR REPLACE VIEW v_person_publik AS SELECT person_id, uname, nama, jenis_personel, id_tele, status FROM person'
    );
    console.log('Database synchronized');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDatabase;
