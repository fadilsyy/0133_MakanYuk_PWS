'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      'CREATE OR REPLACE VIEW v_person_publik AS SELECT person_id, uname, nama, jenis_personel, id_tele, status FROM person;'
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP VIEW IF EXISTS v_person_publik;');
  }
};
