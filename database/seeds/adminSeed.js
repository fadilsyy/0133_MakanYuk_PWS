const bcrypt = require('bcrypt');

const db = require('../../models');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const { buatIdBerikutnya } = require('../../utils/idGenerator');

const { Person, sequelize, Sequelize: { Op } } = db;

const DATA_ADMIN = [
  ['adm.hendri', 'Hendri Kurniawan', '081227100101', 'Jl. Brawijaya No. 12, Kasihan, Bantul'],
  ['adm.ratna', 'Ratna Sari Dewi', '081227100102', 'Jl. Ringroad Barat No. 45, Gamping, Sleman'],
  ['adm.taufik', 'Taufik Hidayatullah', '081227100103', 'Jl. Wates KM 5, Ambarketawang, Sleman']
];

const seedAdmin = async () => {
  const existing = await Person.findAll({
    where: { uname: { [Op.in]: DATA_ADMIN.map(([uname]) => uname) } },
    attributes: ['uname'],
    raw: true
  });
  const sudahAda = new Set(existing.map((r) => r.uname));
  const dataBaru = DATA_ADMIN.filter(([uname]) => !sudahAda.has(uname));

  if (dataBaru.length === 0) {
    return `0 admin ditambahkan (${DATA_ADMIN.length} dilewati).`;
  }

  const hashDefault = await bcrypt.hash(ambilPasswordDefaultSeed(), 10);

  await sequelize.transaction(async (transaction) => {
    let nomor = Number((await buatIdBerikutnya(Person, 'person_id', 'PS-', transaction)).slice(3));
    const baris = dataBaru.map(([uname, nama, noTlpn, alamat]) => ({
      person_id: `PS-${String(nomor++).padStart(3, '0')}`,
      uname,
      pass: hashDefault,
      nama,
      jenis_personel: 'Admin',
      no_tlpn: noTlpn,
      alamat,
      id_tele: null,
      status: 'Aktif'
    }));

    await Person.bulkCreate(baris, { ignoreDuplicates: true, transaction });
  });

  return `${dataBaru.length} admin ditambahkan (${DATA_ADMIN.length - dataBaru.length} dilewati).`;
};

module.exports = seedAdmin;
