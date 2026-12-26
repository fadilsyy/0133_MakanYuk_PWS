module.exports = (sequelize, DataTypes) => {
  const Penugasan = sequelize.define(
    'Penugasan',
    {
      penugasan_id: {
        type: DataTypes.CHAR(6),
        primaryKey: true,
        allowNull: false
      },
      person_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      },
      kode_mk: {
        type: DataTypes.STRING(15),
        allowNull: false
      },
      periode_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      },
      hari: {
        type: DataTypes.ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'),
        allowNull: false
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'penugasan',
      timestamps: false,
      indexes: [
        {
          unique: true,
          name: 'uq_penugasan_person_mk_hari_periode',
          fields: ['person_id', 'kode_mk', 'hari', 'periode_id']
        }
      ]
    }
  );

  Penugasan.associate = (models) => {
    Penugasan.belongsTo(models.Person, { foreignKey: 'person_id', as: 'person' });
    Penugasan.belongsTo(models.Matakuliah, { foreignKey: 'kode_mk', as: 'matakuliah' });
    Penugasan.belongsTo(models.PeriodeAkademik, { foreignKey: 'periode_id', as: 'periode' });
  };

  return Penugasan;
};
