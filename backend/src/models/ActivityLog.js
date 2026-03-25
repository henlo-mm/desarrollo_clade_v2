const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

const ActivityLog = sequelize.define('ActivityLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  task_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  event_type: {
    type: DataTypes.ENUM('creacion', 'cambio_estado', 'edicion'),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
}, {
  tableName: 'activity_logs',
  underscored: true,
  timestamps: true,
  updatedAt: false,
});

module.exports = ActivityLog;
