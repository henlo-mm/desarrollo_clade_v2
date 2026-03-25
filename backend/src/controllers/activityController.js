const { Project, Task, ActivityLog } = require('../models');

const getProjectActivity = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Proyecto no encontrado' });

    const tasks = await Task.findAll({
      where: { project_id: req.params.id },
      attributes: ['id', 'title'],
    });

    if (tasks.length === 0) return res.json([]);

    const taskIds = tasks.map(t => t.id);
    const taskMap = {};
    tasks.forEach(t => { taskMap[t.id] = t.title; });

    const logs = await ActivityLog.findAll({
      where: { task_id: taskIds },
      order: [['createdAt', 'DESC']],
    });

    const result = logs.map(log => ({
      id: log.id,
      taskId: log.task_id,
      taskTitle: taskMap[log.task_id] || '',
      eventType: log.event_type,
      description: log.description,
      createdAt: log.createdAt,
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener historial', error: error.message });
  }
};

module.exports = { getProjectActivity };
