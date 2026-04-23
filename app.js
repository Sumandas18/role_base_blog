const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./app/config/db');
const routes = require('./app/routes'); // Automatically loads index.js
const { setIO: setBlogIO } = require('./app/controllers/BlogController');
const { setIO: setInteractionIO } = require('./app/controllers/InteractionController');

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);
const io = socketio(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Pass IO instance to controllers
setBlogIO(io);
setInteractionIO(io);

// Routes
app.use('/api', routes);

// 404 Handler
app.use((req, res, next) => {
    res.status(404).json({ message: 'Resource not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'Something went wrong on the server',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});

// Socket logic
io.on('connection', (socket) => {
    console.log('New WebSocket Connection...');

    socket.on('join', (data) => {
        const { userId, role } = data;
        socket.join(userId);
        if (role === 'Admin') {
            socket.join('admins');
            console.log(`Admin ${userId} joined admin room`);
        }
        console.log(`User ${userId} joined their notification room`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
