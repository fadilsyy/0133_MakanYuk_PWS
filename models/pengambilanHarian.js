module.exports = (sequelize, DataTypes) => {
  const PengambilanHarian = sequelize.define(
    'PengambilanHarian',
    {
      pengambilan_id: {
        type: DataTypes.CHAR(6),
        primaryKey: true,
        allowNull: false
      },
      person_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      },
      periode_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      },
      tanggal: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      waktu_ambil: {
        type: DataTypes.TIME,
        allowNull: false
      }
    },
    {
      tableName: 'pengambilan_harian',
      timestamps: false,
      indexes: [
        {
          unique: true,
          name: 'uq_pengambilan_person_tanggal',
          fields: ['person_id', 'tanggal']
        }
      ]
    }
  );

  PengambilanHarian.associate = (models) => {
    PengambilanHarian.belongsTo(models.Person, { foreignKey: 'person_id', as: 'person' });
    PengambilanHarian.belongsTo(models.PeriodeAkademik, { foreignKey: 'periode_id', as: 'periode' });
  };

  return PengambilanHarian;
};
