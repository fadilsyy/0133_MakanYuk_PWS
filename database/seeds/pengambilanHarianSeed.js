const { Person, Penugasan, PengambilanHarian } = require('../../models');
const { namaHariWIB, tanggalHariIniWIB, waktuSekarangWIB } = require('../../utils/waktu');

const seedPengambilanHarian = async () => {
  if ((await PengambilanHarian.count()) > 0) {
    return 'Tabel pengambilan_harian sudah berisi data, dilewati.';
  }

  const hariIni = namaHariWIB();
  if (hariIni === 'Minggu') {
    return 'Hari ini Minggu, sampel pengambilan_harian dilewati.';
  }

  const tanggal = tanggalHariIniWIB();
  const waktuAmbil = waktuSekarangWIB().slice(11);

  const kandidat = await Penugasan.findAll({
    where: { periode_id: 'PR-001', hari: hariIni },
    attributes: ['person_id'],
    include: [{ model: Person, as: 'person', where: { status: 'Aktif' }, attributes: [] }],
    order: [['person_id', 'ASC']],
    raw: true
  });

  const targetIds = [...new Set(kandidat.map((k) => k.person_id))].slice(0, 2);
  if (targetIds.length === 0) {
    return 'Tidak ada penugasan aktif untuk hari ini, dilewati.';
  }

  const baris = targetIds.map((person_id, i) => ({
    pengambilan_id: `PG-${String(i + 1).padStart(3, '0')}`,
    person_id,
    periode_id: 'PR-001',
    tanggal,
    waktu_ambil: waktuAmbil
  }));

  await PengambilanHarian.bulkCreate(baris, { ignoreDuplicates: true });
  return `${baris.length} sampel pengambilan harian (${tanggal} ${waktuAmbil}) ditambahkan.`;
};

module.exports = seedPengambilanHarian;
