require('dotenv').config();

const express = require('express');
const cors = require('cors');

const connectDatabase = require('./config/db');
const db = require('./models');
const { periksaEnvServer } = require('./config/env');
const { sukses, gagal } = require('./utils/respons');
const { waktuSekarangWIB } = require('./utils/waktu');
const { ruteTidakDitemukan, penanganError } = require('./middleware/errorHandler');
const { mulaiHapusLogLama, hentikanHapusLogLama } = require('./jobs/hapusLogLama');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const logRoutes = require('./routes/logRoutes');
const masterRoutes = require('./routes/masterRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');

const app = express();
const daftarOrigin = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return next();
});
app.use(cors(daftarOrigin.length > 0 ? { origin: daftarOrigin } : undefined));
app.use(express.json({ limit: '100kb' }));

// Arahkan root ke dokumentasi Swagger UI.
app.get('/', (req, res) => res.redirect('/api-docs'));

// Dokumentasi dan status dapat diakses tanpa login dan tanpa koneksi database.
app.use(require('./docs/swagger'));
app.get('/api/v1/status', (req, res) => (
  sukses(res, 200, 'Layanan aktif', {
    layanan: 'MakanYuk API',
    waktu: waktuSekarangWIB()
  })
));

// Lazy-init koneksi DB agar ramah cold start Vercel Serverless.
let databaseReady = false;
let databasePromise = null;

app.use('/api/v1', async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    databasePromise = null;
    return gagal(res, 500, 'Koneksi database gagal diinisialisasi');
  }
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', userRoutes);
app.use('/api/v1', jadwalRoutes);
app.use('/api/v1', logRoutes);
app.use('/api/v1', masterRoutes);
app.use('/api/v1', chatbotRoutes);

app.use(ruteTidakDitemukan);
app.use(penanganError);

const mulaiServer = async () => {
  const { port } = periksaEnvServer();
  await connectDatabase();
  databaseReady = true;
  mulaiHapusLogLama();

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Server MakanYuk API berjalan di http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
  });

  const tutupServer = (sinyal) => {
    console.log(`Menerima ${sinyal}, menutup server...`);
    hentikanHapusLogLama();

    server.close(async () => {
      try {
        await db.sequelize.close();
      } catch (err) {
        console.error('Gagal menutup koneksi database:', err);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => tutupServer('SIGINT'));
  process.on('SIGTERM', () => tutupServer('SIGTERM'));
};

// Jalankan listener & interval hanya di lokal; Vercel mengimpor app langsung.
if (require.main === module && !process.env.VERCEL) {
  mulaiServer().catch((err) => {
    console.error('Gagal menjalankan server:', err.message);
    process.exit(1);
  });
}

module.exports = app;
