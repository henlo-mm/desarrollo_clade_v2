const express = require('express');
const router = express.Router();
const { getProjects, getProject, createProject, updateProject, deleteProject } = require('../controllers/projectController');
const { getProjectMetrics } = require('../controllers/metricsController');
const { getProjectActivity } = require('../controllers/activityController');
const { exportProject } = require('../controllers/exportController');
const taskRoutes = require('./tasks');
const tagRoutes = require('./tags');

router.get('/', getProjects);
router.post('/', createProject);
router.get('/:id/metrics', getProjectMetrics);
router.get('/:id/activity', getProjectActivity);
router.get('/:id/export', exportProject);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

router.use('/:projectId/tasks', taskRoutes);
router.use('/:projectId/tags', tagRoutes);

module.exports = router;
