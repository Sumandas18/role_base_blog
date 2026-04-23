const express = require('express');
const router = express.Router();
const { handleBlogOps } = require('../controllers/BlogController');

// All methods (GET, POST, PUT, DELETE) handled here for the single endpoint requirement
router.route('/')
    .get(handleBlogOps)
    .post(handleBlogOps);

router.route('/:id')
    .get(handleBlogOps)
    .put(handleBlogOps)
    .delete(handleBlogOps);

module.exports = router;
