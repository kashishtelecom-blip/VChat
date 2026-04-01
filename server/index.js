const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Models
const User = require('./models/User');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// 🔌 MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vchat';
const JWT_SECRET = process.env.JWT_SECRET || 'vchat_secret_key_123';

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ VChat Database Connected"))
  .catch(err => console.error("❌ DB Connection Error:", err));

// -----------------------
// 🔐 AUTHENTICATION ROUTES
// -----------------------

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ username, password: hashedPassword });
    res.status(201).json({ status: 'ok', message: 'User created' });
  } catch (err) {
    res.status(400).json({ status: 'error', error: 'Username already exists' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  const user = await User.findOne({ username: req.body.username });
  if (!user) return res.status(404).json({ status: 'error', error: 'User not found' });

  const isPasswordValid = await bcrypt.compare(req.body.password, user.password);
  if (isPasswordValid) {
    const token = jwt.sign({ username: user.username }, JWT_SECRET);
    return res.json({ status: 'ok', token, username: user.username });
  } else {
    return res.status(401).json({ status: 'error', error: 'Invalid password' });
  }
});

// -----------------------
// ⚡ REAL-TIME CHAT (Socket.io)
// -----------------------
const io = new Server(server, {
  cors: {
    origin: "*", // In production, replace with your Vercel URL
    methods: ["GET", "POST"]
  }
});

io.on('connection', async (socket) => {
  console.log(`👤 User Connected: ${socket.id}`);

  // 1. Load Last 50 Messages from DB
  try {
    const messages = await Message.find().sort({ timestamp: 1 }).limit(50);
    socket.emit("chat_history", messages);
  } catch (err) {
    console.error("Error fetching history:", err);
  }

  // 2. Handle New Message
  socket.on('send_message', async (data) => {
    try {
      const newMessage = new Message({
        text: data.text,
        sender: data.sender,
        timestamp: new Date()
      });
      
      await newMessage.save(); // Save to MongoDB
      
      // Broadcast to everyone ELSE
      socket.broadcast.emit('receive_message', data);
    } catch (err) {
      console.error("Error saving message:", err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Bye user:', socket.id);
  });
});

// Start Server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 VCHAT SERVER RUNNING ON PORT ${PORT}`);
});