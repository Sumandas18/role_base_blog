const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');

let io;
const setIO = (ioInstance) => { io = ioInstance; };

const likeBlog = async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });

        const isLiked = blog.likes.includes(req.user._id);

        if (isLiked) {
            blog.likes = blog.likes.filter(id => id.toString() !== req.user._id.toString());
        } else {
            blog.likes.push(req.user._id);
            
            // Notify Author
            const notification = await Notification.create({
                recipient: blog.author,
                message: `${req.user.name} liked your blog: ${blog.title}`,
                type: 'New Interaction'
            });
            if (io) io.emit('notification', notification);
        }

        await blog.save();
        res.json({ message: isLiked ? 'Like removed' : 'Blog liked', likes: blog.likes.length });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const commentOnBlog = async (req, res) => {
    const { content } = req.body;
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) return res.status(404).json({ message: 'Blog not found' });

        const comment = await Comment.create({
            blog: blog._id,
            user: req.user._id,
            content
        });

        blog.commentCount += 1;
        await blog.save();

        // Notify Author
        const notification = await Notification.create({
            recipient: blog.author,
            message: `${req.user.name} commented on your blog: ${blog.title}`,
            type: 'New Interaction'
        });
        if (io) io.emit('notification', notification);

        res.status(201).json(comment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getComments = async (req, res) => {
    try {
        const comments = await Comment.find({ blog: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
        res.json(comments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { likeBlog, commentOnBlog, getComments, setIO };
