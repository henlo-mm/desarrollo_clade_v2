const { Project, Task, Subtask, Tag } = require('../models');

const exportProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        {
          model: Tag,
          as: 'tags',
          attributes: ['id', 'name', 'color'],
        },
        {
          model: Task,
          as: 'tasks',
          include: [
            {
              model: Subtask,
              as: 'subtasks',
              where: { parent_subtask_id: null },
              required: false,
              include: [{ model: Subtask, as: 'children' }],
            },
            {
              model: Tag,
              as: 'tags',
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    if (!project) return res.status(404).json({ message: 'Proyecto no encontrado' });

    const data = project.toJSON();
    res.json({
      project: {
        id: data.id,
        name: data.name,
        description: data.description,
        deadline: data.deadline,
        status: data.status,
        createdAt: data.created_at,
      },
      tags: data.tags,
      tasks: data.tasks,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al exportar proyecto', error: error.message });
  }
};

module.exports = { exportProject };
