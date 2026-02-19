const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TaskTag = sequelize.define('TaskTag', {
  task_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  tag_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
}, {
  tableName: 'task_tags',
  underscored: true,
  timestamps: false,
});

module.exports = TaskTag;
