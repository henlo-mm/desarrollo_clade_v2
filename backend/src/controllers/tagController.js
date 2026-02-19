const { Tag } = require('../models');

const getProjectTags = async (req, res) => {
  try {
    const tags = await Tag.findAll({
      where: { project_id: req.params.projectId },
      order: [['name', 'ASC']],
    });
    res.json(tags);
  } catch (error) {
    res.status(500).json({ message: 'Error al obtener tags', error: error.message });
  }
};

const createTag = async (req, res) => {
  try {
    const { name, color } = req.body;
    const tag = await Tag.create({
      project_id: req.params.projectId,
      name,
      color: color || '#818cf8',
    });
    res.status(201).json(tag);
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: 'Error de validación', errors: error.errors.map(e => e.message) });
    }
    res.status(500).json({ message: 'Error al crear tag', error: error.message });
  }
};

const deleteTag = async (req, res) => {
  try {
    const tag = await Tag.findOne({ where: { id: req.params.id, project_id: req.params.projectId } });
    if (!tag) return res.status(404).json({ message: 'Tag no encontrado' });
    await tag.destroy();
    res.json({ message: 'Tag eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar tag', error: error.message });
  }
};

module.exports = { getProjectTags, createTag, deleteTag };
