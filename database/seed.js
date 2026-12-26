require('dotenv').config();

const connectDatabase = require('../config/db');
const db = require('../models');
const { periksaEnvDb } = require('../config/env');
const { URUTAN_SEED, jalankanSeed } = require('./seeds');

const argumen = process.argv.slice(2);

if (argumen.includes('--list')) {
  console.log('Target seed tersedia (urutan default `all`):');
  for (const nama of URUTAN_SEED) {
    console.log(`- ${nama}`);
  }
  process.exit(0);
}

const mulai = async () => {
  try {
    periksaEnvDb();
    await connectDatabase();
    await jalankanSeed(argumen);
  } finally {
    await db.sequelize.close();
  }
};

mulai()
  .then(() => {
    console.log('Proses seeding selesai.');
    process.exit(0);
  })
  .catch((err) => {
    console.error(`Seeding gagal: ${err.message}`);
    process.exit(1);
  });
