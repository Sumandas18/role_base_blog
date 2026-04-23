const Blog = require('../models/Blog');
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper to get IO instance (will be set in app.js)
let io;
const setIO = (ioInstance) => { io = ioInstance; };

const handleBlogOps = async (req, res) => {
    const { method } = req;
    const { id } = req.params;
    const secretKey = req.headers['x-secret-key'];
    let user = null;

    // Check for authorization
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            user = await User.findById(decoded.id);
        } catch (error) {
            // Token error but maybe public access? 
            // Requirements say "If request does not contain token AND secret key: Only published blogs returned"
        }
    }

    const hasSecretKey = secretKey === process.env.API_SECRET_KEY;

    switch (method) {
        case 'GET':
            try {
                let query = { status: 'Published' };
                
                // If a specific ID is provided
                if (id) {
                    const blog = await Blog.findById(id).populate('author', 'name').populate('category', 'name');
                    if (!blog) return res.status(404).json({ message: 'Blog not found' });
                    
                    // Permission check for non-published blogs
                    if (blog.status !== 'Published') {
                        if (!user || !hasSecretKey || (user.role === 'Writer' && blog.author.toString() !== user._id.toString())) {
                            return res.status(403).json({ message: 'Unauthorized to view this blog' });
                        }
                    }
                    return res.json(blog);
                }

                if (user && hasSecretKey) {
                    if (user.role === 'Admin') {
                        query = {}; // All blogs
                    } else if (user.role === 'Writer') {
                        query = { $or: [{ status: 'Published' }, { author: user._id }] }; // Own + Published
                    }
                }
                
                const blogs = await Blog.find(query).populate('author', 'name').populate('category', 'name').sort({ createdAt: -1 });
                return res.json(blogs);
            } catch (error) {
                return res.status(500).json({ message: error.message });
            }

        case 'POST':
            if (!user || !hasSecretKey || user.role === 'User') {
                return res.status(401).json({ message: 'Unauthorized for this operation' });
            }
            try {
                const { title, content, category, status } = req.body;
                const blogStatus = user.role === 'Admin' ? (status || 'Published') : 'Pending';
                
                const blog = await Blog.create({
                    title,
                    content,
                    category,
                    author: user._id,
                    status: blogStatus
                });

                if (user.role === 'Writer') {
                    // Notify All Admins
                    const notification = await Notification.create({
                        recipient: null, // Global notification for admins in this implementation
                        message: `New blog submission: ${blog.title}`,
                        type: 'Blog Submission'
                    });
                    if (io) io.to('admins').emit('notification', notification);
                }

                return res.status(201).json(blog);
            } catch (error) {
                return res.status(500).json({ message: error.message });
            }

        case 'PUT':
            if (!user || !hasSecretKey || user.role === 'User') {
                return res.status(401).json({ message: 'Unauthorized for this operation' });
            }
            try {
                const blog = await Blog.findById(id);
                if (!blog) return res.status(404).json({ message: 'Blog not found' });

                // Check permissions
                if (user.role !== 'Admin' && blog.author.toString() !== user._id.toString()) {
                    return res.status(403).json({ message: 'Not authorized to update this blog' });
                }

                const { title, content, category, status } = req.body;
                const oldStatus = blog.status;
                
                blog.title = title || blog.title;
                blog.content = content || blog.content;
                blog.category = category || blog.category;
                
                if (user.role === 'Admin' && status) {
                    blog.status = status;
                    if (oldStatus === 'Pending' && status === 'Published') {
                        // Notify Writer
                        const notification = await Notification.create({
                            recipient: blog.author,
                            message: `Your blog "${blog.title}" has been approved and published!`,
                            type: 'Blog Approval'
                        });
                        if (io) io.emit('notification', notification);
                    }
                }

                const updatedBlog = await blog.save();
                return res.json(updatedBlog);
            } catch (error) {
                return res.status(500).json({ message: error.message });
            }

        case 'DELETE':
            if (!user || !hasSecretKey || user.role === 'User') {
                return res.status(401).json({ message: 'Unauthorized for this operation' });
            }
            try {
                const blog = await Blog.findById(id);
                if (!blog) return res.status(404).json({ message: 'Blog not found' });

                // Check permissions
                if (user.role !== 'Admin' && blog.author.toString() !== user._id.toString()) {
                    return res.status(403).json({ message: 'Not authorized to delete this blog' });
                }

                await blog.deleteOne();
                return res.json({ message: 'Blog removed' });
            } catch (error) {
                return res.status(500).json({ message: error.message });
            }

        default:
            return res.status(405).json({ message: 'Method not allowed' });
    }
};

module.exports = { handleBlogOps, setIO };
