module.exports = (sequelize, DataTypes) => {
  const Person = sequelize.define(
    'Person',
    {
      person_id: {
        type: DataTypes.CHAR(6),
        primaryKey: true,
        allowNull: false
      },
      uname: {
        type: DataTypes.STRING(15),
        allowNull: false,
        unique: true
      },
      pass: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      nama: {
        type: DataTypes.STRING(50),
        allowNull: false
      },
      jenis_personel: {
        type: DataTypes.ENUM('Super Admin', 'Admin', 'Asisten Dosen', 'Instruktur'),
        allowNull: false
      },
      no_tlpn: {
        type: DataTypes.STRING(15),
        allowNull: true,
        unique: true
      },
      alamat: {
        type: DataTypes.STRING(255),
        allowNull: true
      },
      id_tele: {
        type: DataTypes.STRING(20),
        allowNull: true,
        unique: true
      },
      status: {
        type: DataTypes.ENUM('Aktif', 'Nonaktif'),
        allowNull: false,
        defaultValue: 'Aktif'
      }
    },
    {
      tableName: 'person',
      timestamps: false
    }
  );

  Person.associate = (models) => {
    Person.hasMany(models.Penugasan, { foreignKey: 'person_id', as: 'penugasan' });
    Person.hasMany(models.PengambilanHarian, { foreignKey: 'person_id', as: 'pengambilan' });
    Person.hasMany(models.Perangkat, { foreignKey: 'person_id', as: 'perangkat' });
    Person.hasMany(models.LogBroadcast, { foreignKey: 'person_id', as: 'logBroadcast' });
  };

  return Person;
};
