module.exports = (sequelize, DataTypes) => {
  const Matakuliah = sequelize.define(
    'Matakuliah',
    {
      kode_mk: {
        type: DataTypes.STRING(15),
        primaryKey: true,
        allowNull: false
      },
      nama_matakuliah: {
        type: DataTypes.STRING(100),
        allowNull: false
      }
    },
    {
      tableName: 'matakuliah',
      timestamps: false
    }
  );

  Matakuliah.associate = (models) => {
    Matakuliah.hasMany(models.Penugasan, { foreignKey: 'kode_mk', as: 'penugasan' });
  };

  return Matakuliah;
};
