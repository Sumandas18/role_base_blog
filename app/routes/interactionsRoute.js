const express = require('express');
const router = express.Router();
const { likeBlog, commentOnBlog, getComments } = require('../controllers/InteractionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/:id/like', protect, likeBlog);
router.post('/:id/comment', protect, commentOnBlog);
router.get('/:id/comments', getComments);

module.exports = router;
