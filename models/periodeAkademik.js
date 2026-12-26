module.exports = (sequelize, DataTypes) => {
  const PeriodeAkademik = sequelize.define(
    'PeriodeAkademik',
    {
      periode_id: {
        type: DataTypes.CHAR(6),
        primaryKey: true,
        allowNull: false
      },
      tahun_ajaran: {
        type: DataTypes.STRING(9),
        allowNull: false
      },
      semester: {
        type: DataTypes.ENUM('Ganjil', 'Genap'),
        allowNull: false
      }
    },
    {
      tableName: 'periode_akademik',
      timestamps: false,
      indexes: [
        {
          unique: true,
          name: 'uq_periode_tahun_semester',
          fields: ['tahun_ajaran', 'semester']
        }
      ]
    }
  );

  PeriodeAkademik.associate = (models) => {
    PeriodeAkademik.hasMany(models.Penugasan, { foreignKey: 'periode_id', as: 'penugasan' });
    PeriodeAkademik.hasMany(models.PengambilanHarian, { foreignKey: 'periode_id', as: 'pengambilan' });
  };

  return PeriodeAkademik;
};
