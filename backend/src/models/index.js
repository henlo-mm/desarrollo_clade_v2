const sequelize = require('../config/database');
const Project = require('./Project');
const Task = require('./Task');
const Subtask = require('./Subtask');
const Tag = require('./Tag');
const TaskTag = require('./TaskTag');
const ActivityLog = require('./ActivityLog');

// Project <-> Task
Project.hasMany(Task, { foreignKey: 'project_id', as: 'tasks', onDelete: 'CASCADE' });
Task.belongsTo(Project, { foreignKey: 'project_id', as: 'project' });

// Task <-> Subtask (top-level)
Task.hasMany(Subtask, { foreignKey: 'task_id', as: 'subtasks', onDelete: 'CASCADE' });
Subtask.belongsTo(Task, { foreignKey: 'task_id', as: 'task' });

// Subtask <-> Subtask (children, max 2 levels)
Subtask.hasMany(Subtask, { foreignKey: 'parent_subtask_id', as: 'children', onDelete: 'CASCADE' });
Subtask.belongsTo(Subtask, { foreignKey: 'parent_subtask_id', as: 'parent' });

// Project <-> Tag
Project.hasMany(Tag, { foreignKey: 'project_id', as: 'tags', onDelete: 'CASCADE' });
Tag.belongsTo(Project, { foreignKey: 'project_id', as: 'project' });

// Task <-> Tag (many-to-many)
Task.belongsToMany(Tag, { through: TaskTag, foreignKey: 'task_id', otherKey: 'tag_id', as: 'tags' });
Tag.belongsToMany(Task, { through: TaskTag, foreignKey: 'tag_id', otherKey: 'task_id', as: 'tasks' });

// Task <-> ActivityLog
Task.hasMany(ActivityLog, { foreignKey: 'task_id', as: 'activityLogs', onDelete: 'CASCADE' });
ActivityLog.belongsTo(Task, { foreignKey: 'task_id', as: 'task' });

module.exports = { sequelize, Project, Task, Subtask, Tag, TaskTag, ActivityLog };
