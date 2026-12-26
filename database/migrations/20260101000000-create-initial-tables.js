'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('person', {
      person_id: { type: Sequelize.CHAR(6), primaryKey: true, allowNull: false },
      uname: { type: Sequelize.STRING(15), allowNull: false, unique: true },
      pass: { type: Sequelize.STRING(255), allowNull: false },
      nama: { type: Sequelize.STRING(50), allowNull: false },
      jenis_personel: {
        type: Sequelize.ENUM('Super Admin', 'Admin', 'Asisten Dosen', 'Instruktur'),
        allowNull: false
      },
      no_tlpn: { type: Sequelize.STRING(15), allowNull: true, unique: true },
      alamat: { type: Sequelize.STRING(255), allowNull: true },
      id_tele: { type: Sequelize.STRING(20), allowNull: true, unique: true },
      status: {
        type: Sequelize.ENUM('Aktif', 'Nonaktif'),
        allowNull: false,
        defaultValue: 'Aktif'
      }
    });

    await queryInterface.createTable('periode_akademik', {
      periode_id: { type: Sequelize.CHAR(6), primaryKey: true, allowNull: false },
      tahun_ajaran: { type: Sequelize.STRING(9), allowNull: false },
      semester: { type: Sequelize.ENUM('Ganjil', 'Genap'), allowNull: false }
    });
    await queryInterface.addIndex('periode_akademik', ['tahun_ajaran', 'semester'], {
      unique: true,
      name: 'uq_periode_tahun_semester'
    });

    await queryInterface.createTable('matakuliah', {
      kode_mk: { type: Sequelize.STRING(15), primaryKey: true, allowNull: false },
      nama_matakuliah: { type: Sequelize.STRING(100), allowNull: false }
    });

    await queryInterface.createTable('penugasan', {
      penugasan_id: { type: Sequelize.CHAR(6), primaryKey: true, allowNull: false },
      person_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'person', key: 'person_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      kode_mk: {
        type: Sequelize.STRING(15),
        allowNull: false,
        references: { model: 'matakuliah', key: 'kode_mk' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      periode_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'periode_akademik', key: 'periode_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      hari: {
        type: Sequelize.ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'),
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW')
      }
    });
    await queryInterface.addIndex('penugasan', ['person_id', 'kode_mk', 'hari', 'periode_id'], {
      unique: true,
      name: 'uq_penugasan_person_mk_hari_periode'
    });

    await queryInterface.createTable('pengambilan_harian', {
      pengambilan_id: { type: Sequelize.CHAR(6), primaryKey: true, allowNull: false },
      person_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'person', key: 'person_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      periode_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'periode_akademik', key: 'periode_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      tanggal: { type: Sequelize.DATEONLY, allowNull: false },
      waktu_ambil: { type: Sequelize.TIME, allowNull: false }
    });
    await queryInterface.addIndex('pengambilan_harian', ['person_id', 'tanggal'], {
      unique: true,
      name: 'uq_pengambilan_person_tanggal'
    });

    await queryInterface.createTable('perangkat', {
      fcm_token: { type: Sequelize.STRING(255), primaryKey: true, allowNull: false },
      person_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'person', key: 'person_id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      }
    });

    await queryInterface.createTable('log_broadcast', {
      id_log: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      person_id: {
        type: Sequelize.CHAR(6),
        allowNull: false,
        references: { model: 'person', key: 'person_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      waktu_kirim: { type: Sequelize.DATE, allowNull: false },
      keterangan: { type: Sequelize.STRING(255), allowNull: true }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('log_broadcast');
    await queryInterface.dropTable('perangkat');
    await queryInterface.dropTable('pengambilan_harian');
    await queryInterface.dropTable('penugasan');
    await queryInterface.dropTable('matakuliah');
    await queryInterface.dropTable('periode_akademik');
    await queryInterface.dropTable('person');
  }
};
