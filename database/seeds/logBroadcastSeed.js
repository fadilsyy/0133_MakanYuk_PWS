const db = require('../../models');
const { formatWaktuWIB, namaHariWIB } = require('../../utils/waktu');

const { Person, LogBroadcast, Sequelize: { Op } } = db;

const CONTOH_KETERANGAN = [
  'Makan siang sudah tersedia',
  'Pengingat berkala makan siang',
  'Pengingat makan siang sebelum QR kedaluwarsa'
];

const buatWaktuAcakWIB = (referensi = new Date()) => {
  const hariMundur = 1 + Math.floor(Math.random() * 59);
  const offsetJamDetik = 11 * 3600 + Math.floor(Math.random() * (5 * 3600));
  const tanggalDasar = new Date(referensi.getTime() - hariMundur * 86400000);
  const [tahun, bulan, tanggal] = formatWaktuWIB(tanggalDasar).slice(0, 10).split('-').map(Number);

  const jam = Math.floor(offsetJamDetik / 3600);
  const menit = Math.floor((offsetJamDetik % 3600) / 60);
  const detik = offsetJamDetik % 60;

  return new Date(Date.UTC(tahun, bulan - 1, tanggal, jam, menit, detik) - 7 * 3600000);
};

const seedLogBroadcast = async () => {
  if ((await LogBroadcast.count()) > 0) {
    return 'Tabel log_broadcast sudah berisi data, dilewati.';
  }

  const penerima = await Person.findAll({
    where: { jenis_personel: { [Op.in]: ['Asisten Dosen', 'Instruktur'] } },
    attributes: ['person_id'],
    order: [['person_id', 'ASC']],
    raw: true
  });
  if (penerima.length === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }

  const referensi = new Date();
  const barisLog = [];

  for (let i = 0; i < 120; i += 1) {
    const waktuAcak = buatWaktuAcakWIB(referensi);
    if (namaHariWIB(waktuAcak) === 'Minggu') continue;

    barisLog.push({
      person_id: penerima[i % penerima.length].person_id,
      waktu_kirim: waktuAcak,
      keterangan: CONTOH_KETERANGAN[Math.floor(Math.random() * CONTOH_KETERANGAN.length)]
    });
  }

  if (barisLog.length === 0) {
    return '0 log broadcast acak ditambahkan.';
  }

  await LogBroadcast.bulkCreate(barisLog);
  return `${barisLog.length} log broadcast acak ditambahkan.`;
};

module.exports = seedLogBroadcast;
