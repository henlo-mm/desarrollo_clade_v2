const express = require('express');
const router = express.Router();
const { getProjects, getProject, createProject, updateProject, deleteProject } = require('../controllers/projectController');
const taskRoutes = require('./tasks');
const tagRoutes = require('./tags');

router.get('/', getProjects);
router.post('/', createProject);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

router.use('/:projectId/tasks', taskRoutes);
router.use('/:projectId/tags', tagRoutes);

module.exports = router;
