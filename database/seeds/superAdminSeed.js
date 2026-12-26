const bcrypt = require('bcrypt');

const db = require('../../models');
const { ambilConfigSuperAdmin } = require('../../config/env');
const { buatIdBerikutnya } = require('../../utils/idGenerator');

const { Person, sequelize } = db;

const seedSuperAdmin = async () => {
  const data = ambilConfigSuperAdmin();

  if (await Person.findOne({ where: { jenis_personel: 'Super Admin' }, attributes: ['person_id'] })) {
    return 'Super Admin sudah ada, dilewati.';
  }

  const [unameAda, noTlpnAda] = await Promise.all([
    Person.findOne({ where: { uname: data.uname }, attributes: ['person_id'] }),
    Person.findOne({ where: { no_tlpn: data.no_tlpn }, attributes: ['person_id'] })
  ]);

  if (unameAda) throw new Error(`Uname '${data.uname}' sudah dipakai di tabel person.`);
  if (noTlpnAda) throw new Error(`Nomor telepon '${data.no_tlpn}' sudah dipakai di tabel person.`);

  const hashPassword = await bcrypt.hash(data.password, 10);

  await sequelize.transaction(async (transaction) => {
    const personId = await buatIdBerikutnya(Person, 'person_id', 'PS-', transaction);
    await Person.create({
      person_id: personId,
      uname: data.uname,
      pass: hashPassword,
      nama: data.nama_admin,
      jenis_personel: 'Super Admin',
      no_tlpn: data.no_tlpn,
      alamat: data.alamat,
      id_tele: null,
      status: 'Aktif'
    }, { transaction });
  });

  return `Super Admin '${data.uname}' berhasil dibuat.`;
};

module.exports = seedSuperAdmin;
