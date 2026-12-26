const { PeriodeAkademik } = require('../../models');

const DATA_PERIODE = [
  { periode_id: 'PR-001', tahun_ajaran: '2026/2027', semester: 'Ganjil' }
];

const seedPeriodeAkademik = async () => {
  const hasil = await PeriodeAkademik.bulkCreate(DATA_PERIODE, { ignoreDuplicates: true });
  return `${hasil.length} periode akademik diproses (${DATA_PERIODE.length} total).`;
};

module.exports = seedPeriodeAkademik;
