const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Tag = sequelize.define('Tag', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  project_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El nombre del tag no puede estar vacío' },
    },
  },
  color: {
    type: DataTypes.STRING(7),
    allowNull: false,
    defaultValue: '#818cf8',
  },
}, {
  tableName: 'tags',
  underscored: true,
});

module.exports = Tag;
