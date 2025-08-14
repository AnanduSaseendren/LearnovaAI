import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import scheduleRoutes from './routes/schedules.js';
import examRoutes from './routes/exams.js';
import mentoringRoutes from './routes/mentoring.js';
import leaderboardRoutes from './routes/leaderboard.js';
import dashboardRoutes from './routes/dashboard.js';

// Import models for initialization
import './models/User.js';
import './models/Schedule.js';
import './models/Exam.js';
import './models/MentorMatch.js';
import './models/Leaderboard.js';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ MongoDB Connection Fix
mongoose.connect(process.env.MONGODB_URI, {
  // useNewUrlParser: true,
  // useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB');
  initializeData();
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/mentoring', mentoringRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join_exam', (examId) => {
    socket.join(`exam_${examId}`);
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Scheduled tasks
cron.schedule('0 9 * * 1', async () => {
  console.log('🔄 Running weekly schedule generation...');
  // Auto-generate weekly schedules
});

cron.schedule('0 0 * * *', async () => {
  console.log('🔄 Updating leaderboard...');
  // Update daily leaderboard
});

// Initialize sample data
async function initializeData() {
  try {
    const User = mongoose.model('User');
    const userCount = await User.countDocuments();
    
    if (userCount === 0) {
      console.log('🌱 Initializing sample data...');
      
      await User.create([
        {
          name: 'Admin User',
          email: 'admin@learnovaai.com',
          password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password: admin123
          role: 'admin'
        },
        {
          name: 'Dr. Sarah Johnson',
          email: 'sarah@learnovaai.com',
          password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'mentor',
          skills: ['React', 'Node.js', 'MongoDB', 'AWS'],
          specialization: 'Full Stack Development',
          experience: 8
        },
        {
          name: 'Alice Johnson',
          email: 'alice@learnovaai.com',
          password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
          role: 'intern',
          skills: ['HTML', 'CSS', 'JavaScript'],
          interests: ['React', 'Frontend Development']
        }
      ]);
      
      console.log('✅ Sample data initialized');
    }
  } catch (error) {
    console.error('❌ Error initializing data:', error);
  }
}

// Global error handler
app.use((error, req, res, next) => {
  console.error('❌ Server Error:', error);
  res.status(500).json({ message: 'Internal server error' });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
});

export { io };
