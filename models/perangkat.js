module.exports = (sequelize, DataTypes) => {
  const Perangkat = sequelize.define(
    'Perangkat',
    {
      fcm_token: {
        type: DataTypes.STRING(255),
        primaryKey: true,
        allowNull: false
      },
      person_id: {
        type: DataTypes.CHAR(6),
        allowNull: false
      }
    },
    {
      tableName: 'perangkat',
      timestamps: false
    }
  );

  Perangkat.associate = (models) => {
    Perangkat.belongsTo(models.Person, {
      foreignKey: 'person_id',
      as: 'person',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });
  };

  return Perangkat;
};
