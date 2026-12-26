module.exports = (sequelize, DataTypes) => {
  const LogBroadcast = sequelize.define(
    'LogBroadcast',
    {
      id_log: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      person_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      },
      waktu_kirim: {
        type: DataTypes.DATE,
        allowNull: false
      },
      keterangan: {
        type: DataTypes.STRING(255),
        allowNull: true
      }
    },
    {
      tableName: 'log_broadcast',
      timestamps: false
    }
  );

  LogBroadcast.associate = (models) => {
    LogBroadcast.belongsTo(models.Person, { foreignKey: 'person_id', as: 'person' });
  };

  return LogBroadcast;
};
