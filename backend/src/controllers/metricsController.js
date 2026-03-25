const { Project, Task } = require('../models');

const getProjectMetrics = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Proyecto no encontrado' });

    const tasks = await Task.findAll({
      where: { project_id: req.params.id },
      attributes: ['id', 'status', 'estimated_hours'],
    });

    const tasksByStatus = { backlog: 0, en_progreso: 0, testing: 0, terminada: 0 };
    let totalEstimated = 0;
    let completedEstimated = 0;

    for (const task of tasks) {
      tasksByStatus[task.status] = (tasksByStatus[task.status] || 0) + 1;
      const hours = parseFloat(task.estimated_hours) || 0;
      totalEstimated += hours;
      if (task.status === 'terminada') completedEstimated += hours;
    }

    const totalTasks = tasks.length;
    const completedTasks = tasksByStatus.terminada;
    const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    res.json({
      projectId: parseInt(req.params.id),
      totalTasks,
      completedTasks,
      progressPercent,
      tasksByStatus,
      estimatedHours: {
        total: parseFloat(totalEstimated.toFixed(2)),
        completed: parseFloat(completedEstimated.toFixed(2)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener métricas', error: error.message });
  }
};

module.exports = { getProjectMetrics };
