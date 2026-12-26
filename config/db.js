const db = require('../models');

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database connected successfully');

    // Hindari { alter: true } karena kolom ENUM PostgreSQL rawan bentrok saat sync berulang
    await db.sequelize.sync();
    console.log('Database synchronized');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDatabase;
