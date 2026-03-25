const { Task, Subtask, Tag, ActivityLog } = require('../models');

const subtaskInclude = {
  model: Subtask,
  as: 'subtasks',
  where: { parent_subtask_id: null },
  required: false,
  include: [{ model: Subtask, as: 'children', order: [['created_at', 'ASC']] }],
};

const tagInclude = { model: Tag, as: 'tags', through: { attributes: [] } };

const getTasks = async (req, res) => {
  try {
    const tasks = await Task.findAll({
      where: { project_id: req.params.projectId },
      include: [subtaskInclude, tagInclude],
      order: [['created_at', 'ASC']],
    });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener tareas', error: error.message });
  }
};

const getTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: { id: req.params.id, project_id: req.params.projectId },
      include: [subtaskInclude, tagInclude],
    });
    if (!task) return res.status(404).json({ message: 'Tarea no encontrada' });
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener tarea', error: error.message });
  }
};

const createTask = async (req, res) => {
  try {
    const { title, description, priority, status, estimated_hours, tagIds } = req.body;
    const task = await Task.create({
      project_id: req.params.projectId,
      title,
      description,
      priority: priority || 'media',
      status: status || 'backlog',
      estimated_hours: estimated_hours || 0,
    });
    if (tagIds && tagIds.length > 0) {
      await task.setTags(tagIds);
    }
    const result = await Task.findByPk(task.id, { include: [tagInclude] });
    ActivityLog.create({
      task_id: task.id,
      event_type: 'creacion',
      description: `Tarea creada: "${title}"`,
    }).catch(e => console.error('ActivityLog error:', e));
    res.status(201).json(result);
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error al crear tarea', error: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: { id: req.params.id, project_id: req.params.projectId },
    });
    if (!task) return res.status(404).json({ message: 'Tarea no encontrada' });
    const { title, description, priority, status, estimated_hours, tagIds } = req.body;
    const previousStatus = task.status;
    await task.update({ title, description, priority, status, estimated_hours });
    if (tagIds !== undefined) {
      await task.setTags(tagIds);
    }
    const result = await Task.findByPk(task.id, { include: [tagInclude] });
    const eventType = (status && status !== previousStatus) ? 'cambio_estado' : 'edicion';
    const logDescription = eventType === 'cambio_estado'
      ? `Estado cambiado a '${status}'`
      : `Tarea editada: "${task.title}"`;
    ActivityLog.create({
      task_id: task.id,
      event_type: eventType,
      description: logDescription,
    }).catch(e => console.error('ActivityLog error:', e));
    res.json(result);
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error al actualizar tarea', error: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      where: { id: req.params.id, project_id: req.params.projectId },
    });
    if (!task) return res.status(404).json({ message: 'Tarea no encontrada' });
    await task.destroy();
    res.json({ message: 'Tarea eliminada exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar tarea', error: error.message });
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
