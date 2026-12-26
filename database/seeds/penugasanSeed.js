const db = require('../../models');
const { waktuSekarangWIB, parseWaktuWIB } = require('../../utils/waktu');

const { PeriodeAkademik, Matakuliah, Person, Penugasan, Sequelize: { Op } } = db;

const DATA_PENUGASAN = [
  ['PN-001', 'rizky.pratama', 'TI104', 'PR-001', 'Senin'],
  ['PN-002', 'rizky.pratama', 'TI105', 'PR-001', 'Rabu'],
  ['PN-003', 'rizky.pratama', 'TI303', 'PR-001', 'Jumat'],
  ['PN-004', 'nadia.putri', 'TI104', 'PR-001', 'Senin'],
  ['PN-005', 'nadia.putri', 'TI304', 'PR-001', 'Kamis'],
  ['PN-006', 'fajar.nugroho', 'TI105', 'PR-001', 'Selasa'],
  ['PN-007', 'fajar.nugroho', 'TI305', 'PR-001', 'Kamis'],
  ['PN-008', 'fajar.nugroho', 'TI501', 'PR-001', 'Sabtu'],
  ['PN-009', 'siti.rahma', 'TI303', 'PR-001', 'Senin'],
  ['PN-010', 'siti.rahma', 'TI304', 'PR-001', 'Selasa'],
  ['PN-011', 'dimas.saputra', 'TI305', 'PR-001', 'Selasa'],
  ['PN-012', 'dimas.saputra', 'TI502', 'PR-001', 'Jumat'],
  ['PN-013', 'aulia.azzahra', 'TI501', 'PR-001', 'Rabu'],
  ['PN-014', 'aulia.azzahra', 'TI503', 'PR-001', 'Jumat'],
  ['PN-015', 'bagas.wijaya', 'TI502', 'PR-001', 'Rabu'],
  ['PN-016', 'bagas.wijaya', 'TI104', 'PR-001', 'Sabtu'],
  ['PN-017', 'intan.permata', 'TI503', 'PR-001', 'Senin'],
  ['PN-018', 'intan.permata', 'TI105', 'PR-001', 'Kamis'],
  ['PN-019', 'intan.permata', 'TI303', 'PR-001', 'Sabtu'],
  ['PN-020', 'rehan.hidayat', 'TI104', 'PR-001', 'Selasa'],
  ['PN-021', 'rehan.hidayat', 'TI304', 'PR-001', 'Rabu'],
  ['PN-022', 'salma.hanifah', 'TI303', 'PR-001', 'Kamis'],
  ['PN-023', 'salma.hanifah', 'TI305', 'PR-001', 'Jumat'],
  ['PN-024', 'ilham.maulana', 'TI304', 'PR-001', 'Senin'],
  ['PN-025', 'ilham.maulana', 'TI501', 'PR-001', 'Jumat'],
  ['PN-026', 'dewi.lestari', 'TI502', 'PR-001', 'Selasa'],
  ['PN-027', 'dewi.lestari', 'TI503', 'PR-001', 'Sabtu'],
  ['PN-028', 'farhan.akbar', 'TI305', 'PR-001', 'Rabu'],
  ['PN-029', 'farhan.akbar', 'TI104', 'PR-001', 'Kamis'],
  ['PN-030', 'tiara.kusuma', 'TI501', 'PR-001', 'Kamis'],
  ['PN-031', 'tiara.kusuma', 'TI105', 'PR-001', 'Sabtu'],
  ['PN-032', 'yusuf.hakim', 'TI305', 'PR-001', 'Senin'],
  ['PN-033', 'yusuf.hakim', 'TI503', 'PR-001', 'Selasa'],
  ['PN-034', 'yusuf.hakim', 'TI104', 'PR-001', 'Jumat'],
  ['PN-035', 'ins.budi', 'TI105', 'PR-001', 'Senin'],
  ['PN-036', 'ins.budi', 'TI303', 'PR-001', 'Rabu'],
  ['PN-037', 'ins.budi', 'TI304', 'PR-001', 'Jumat'],
  ['PN-038', 'ins.rina', 'TI303', 'PR-001', 'Selasa'],
  ['PN-039', 'ins.rina', 'TI502', 'PR-001', 'Kamis'],
  ['PN-040', 'ins.agus', 'TI501', 'PR-001', 'Senin'],
  ['PN-041', 'ins.agus', 'TI503', 'PR-001', 'Kamis'],
  ['PN-042', 'ins.agus', 'TI304', 'PR-001', 'Sabtu'],
  ['PN-043', 'ins.maya', 'TI501', 'PR-001', 'Selasa'],
  ['PN-044', 'ins.maya', 'TI503', 'PR-001', 'Rabu'],
  ['PN-045', 'ins.maya', 'TI105', 'PR-001', 'Jumat'],
  ['PN-046', 'ins.hendra', 'TI104', 'PR-001', 'Rabu'],
  ['PN-047', 'ins.hendra', 'TI305', 'PR-001', 'Sabtu']
];

const seedPenugasan = async () => {
  const [periodeAda, jumlahMk, daftarPerson] = await Promise.all([
    PeriodeAkademik.findByPk('PR-001'),
    Matakuliah.count(),
    Person.findAll({
      where: { jenis_personel: { [Op.in]: ['Asisten Dosen', 'Instruktur'] } },
      attributes: ['person_id', 'uname'],
      raw: true
    })
  ]);

  if (!periodeAda) throw new Error('Dependensi belum terpenuhi: jalankan seed periode_akademik terlebih dahulu.');
  if (jumlahMk === 0) throw new Error('Dependensi belum terpenuhi: jalankan seed matakuliah terlebih dahulu.');
  if (daftarPerson.length === 0) throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');

  const petaPersonId = new Map(daftarPerson.map((p) => [p.uname, p.person_id]));
  const createdAt = parseWaktuWIB(waktuSekarangWIB());

  const baris = DATA_PENUGASAN.map(([penugasan_id, uname, kode_mk, periode_id, hari]) => {
    const person_id = petaPersonId.get(uname);
    if (!person_id) throw new Error(`Akun penerima '${uname}' belum ada di tabel person.`);
    return { penugasan_id, person_id, kode_mk, periode_id, hari, created_at: createdAt };
  });

  await Penugasan.bulkCreate(baris, { ignoreDuplicates: true });
  return `${baris.length} penugasan diproses.`;
};

module.exports = seedPenugasan;
