import express from 'express';
import User from '../models/User.js';
import { authenticateToken, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all users with optional role filter
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;
    const query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user (admin only)
router.put('/:id', authenticateToken, authorize('admin'), async (req, res) => {
  try {
    const { name, email, role, skills, specialization, experience, rating, availability } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        name,
        email,
        role,
        skills,
        specialization,
        experience,
        rating,
        availability
      },
      { new: true, select: '-password' }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/:id', authenticateToken, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user statistics
router.get('/:id/stats', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get additional statistics based on user role
    let stats = {
      user,
      joinDate: user.createdAt,
      lastActive: user.lastLogin
    };

    if (user.role === 'intern') {
      // Get intern-specific stats
      const Schedule = (await import('../models/Schedule.js')).default;
      const Exam = (await import('../models/Exam.js')).default;
      
      const scheduleCount = await Schedule.countDocuments({ intern: user._id });
      const examResults = await Exam.aggregate([
        { $unwind: '$participants' },
        { $match: { 'participants.user': user._id, 'participants.status': 'completed' } },
        { $group: { _id: null, avgScore: { $avg: '$participants.score' }, count: { $sum: 1 } } }
      ]);

      stats.schedules = scheduleCount;
      stats.examsCompleted = examResults[0]?.count || 0;
      stats.averageScore = examResults[0]?.avgScore || 0;
    }

    if (user.role === 'mentor') {
      // Get mentor-specific stats
      const MentorMatch = (await import('../models/MentorMatch.js')).default;
      
      const matches = await MentorMatch.countDocuments({ mentor: user._id, status: 'active' });
      const totalSessions = await MentorMatch.aggregate([
        { $match: { mentor: user._id } },
        { $project: { sessionCount: { $size: '$sessions' } } },
        { $group: { _id: null, total: { $sum: '$sessionCount' } } }
      ]);

      stats.activeMentees = matches;
      stats.totalSessions = totalSessions[0]?.total || 0;
    }

    res.json(stats);
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;