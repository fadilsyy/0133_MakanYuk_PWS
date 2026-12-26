require('dotenv').config();

const express = require('express');
const cors = require('cors');

const connectDatabase = require('./config/db');
const db = require('./models');
const { periksaEnvServer } = require('./config/env');
const { sukses } = require('./utils/respons');
const { waktuSekarangWIB } = require('./utils/waktu');
const { ruteTidakDitemukan, penanganError } = require('./middleware/errorHandler');
const { mulaiHapusLogLama, hentikanHapusLogLama } = require('./jobs/hapusLogLama');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const logRoutes = require('./routes/logRoutes');
const masterRoutes = require('./routes/masterRoutes');

let port;
try {
  ({ port } = periksaEnvServer());
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Dokumentasi Swagger dapat diakses tanpa login dan tanpa koneksi database.
app.use(require('./docs/swagger'));

app.get('/api/v1/status', (req, res) => (
  sukses(res, 200, 'Layanan aktif', {
    layanan: 'MakanYuk API',
    waktu: waktuSekarangWIB()
  })
));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', userRoutes);
app.use('/api/v1', jadwalRoutes);
app.use('/api/v1', logRoutes);
app.use('/api/v1', masterRoutes);

app.use(ruteTidakDitemukan);
app.use(penanganError);

const mulaiServer = async () => {
  await connectDatabase();
  mulaiHapusLogLama();

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Server MakanYuk API berjalan di http://0.0.0.0:${port}`);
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

if (require.main === module) {
  mulaiServer().catch((err) => {
    console.error('Gagal menjalankan server:', err.message);
    process.exit(1);
  });
}

module.exports = app;
