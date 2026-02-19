const express = require('express');
const router = express.Router({ mergeParams: true });
const { getProjectTags, createTag, deleteTag } = require('../controllers/tagController');

router.get('/', getProjectTags);
router.post('/', createTag);
router.delete('/:id', deleteTag);

module.exports = router;
