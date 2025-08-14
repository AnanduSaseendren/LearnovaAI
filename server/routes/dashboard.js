import express from 'express';
import User from '../models/User.js';
import Schedule from '../models/Schedule.js';
import Exam from '../models/Exam.js';
import MentorMatch from '../models/MentorMatch.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const stats = {};

    if (req.user.role === 'admin') {
      // Admin dashboard stats
      stats.activeInterns = await User.countDocuments({ role: 'intern', isActive: true });
      stats.mentorsAvailable = await User.countDocuments({ 
        role: 'mentor', 
        isActive: true, 
        availability: { $in: ['Available', 'Limited'] }
      });
      stats.scheduledTasks = await Schedule.aggregate([
        { $unwind: '$tasks' },
        { $match: { 'tasks.status': { $in: ['pending', 'in-progress'] } } },
        { $count: 'total' }
      ]);
      stats.completedExams = await Exam.countDocuments({ status: 'completed' });
      
      // Format aggregation results
      stats.scheduledTasks = stats.scheduledTasks[0]?.total || 0;
    } else if (req.user.role === 'mentor') {
      // Mentor dashboard stats
      stats.activeMentees = await MentorMatch.countDocuments({ 
        mentor: req.user._id, 
        status: 'active' 
      });
      stats.upcomingSessions = await MentorMatch.aggregate([
        { $match: { mentor: req.user._id, status: 'active' } },
        { $unwind: '$sessions' },
        { $match: { 
          'sessions.status': 'scheduled',
          'sessions.date': { $gte: new Date() }
        }},
        { $count: 'total' }
      ]);
      stats.scheduledTasks = await Schedule.countDocuments({
        mentor: req.user._id,
        status: 'active'
      });
      stats.completedExams = await Exam.countDocuments({
        instructor: req.user._id,
        status: 'completed'
      });
      
      stats.upcomingSessions = stats.upcomingSessions[0]?.total || 0;
    } else {
      // Intern dashboard stats
      stats.activeSchedules = await Schedule.countDocuments({
        intern: req.user._id,
        status: 'active'
      });
      stats.completedTasks = await Schedule.aggregate([
        { $match: { intern: req.user._id } },
        { $unwind: '$tasks' },
        { $match: { 'tasks.status': 'completed' } },
        { $count: 'total' }
      ]);
      stats.upcomingExams = await Exam.aggregate([
        { $unwind: '$participants' },
        { $match: { 
          'participants.user': req.user._id,
          'participants.status': 'registered',
          scheduledDate: { $gte: new Date() }
        }},
        { $count: 'total' }
      ]);
      stats.averageScore = await Exam.aggregate([
        { $unwind: '$participants' },
        { $match: { 
          'participants.user': req.user._id,
          'participants.status': 'completed'
        }},
        { $group: { _id: null, avg: { $avg: '$participants.score' } } }
      ]);
      
      stats.completedTasks = stats.completedTasks[0]?.total || 0;
      stats.upcomingExams = stats.upcomingExams[0]?.total || 0;
      stats.averageScore = stats.averageScore[0]?.avg || 0;
    }

    res.json(stats);
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get recent activities
router.get('/activities', authenticateToken, async (req, res) => {
  try {
    const activities = [];

    if (req.user.role === 'admin') {
      // Get recent system activities
      const recentMatches = await MentorMatch.find({ status: 'active' })
        .populate('mentor', 'name')
        .populate('mentee', 'name')
        .sort({ createdAt: -1 })
        .limit(3);

      const recentExams = await Exam.find({ status: { $in: ['active', 'completed'] } })
        .populate('instructor', 'name')
        .sort({ updatedAt: -1 })
        .limit(3);

      recentMatches.forEach(match => {
        activities.push({
          type: 'Mentor Assignment',
          description: `${match.mentor.name} assigned to ${match.mentee.name}`,
          time: match.createdAt,
          icon: 'Users'
        });
      });

      recentExams.forEach(exam => {
        const completedCount = exam.participants.filter(p => p.status === 'completed').length;
        activities.push({
          type: 'Exam Update',
          description: `${exam.title} - ${completedCount} participants completed`,
          time: exam.updatedAt,
          icon: 'BookOpen'
        });
      });
    } else if (req.user.role === 'mentor') {
      // Get mentor-specific activities
      const matches = await MentorMatch.find({ mentor: req.user._id })
        .populate('mentee', 'name')
        .sort({ updatedAt: -1 })
        .limit(5);

      matches.forEach(match => {
        const recentSession = match.sessions
          .filter(s => s.status === 'completed')
          .sort((a, b) => b.date - a.date)[0];

        if (recentSession) {
          activities.push({
            type: 'Session Completed',
            description: `Mentoring session with ${match.mentee.name}`,
            time: recentSession.date,
            icon: 'Target'
          });
        }
      });
    } else {
      // Get intern-specific activities
      const schedules = await Schedule.find({ intern: req.user._id })
        .populate('mentor', 'name')
        .sort({ updatedAt: -1 })
        .limit(3);

      const examResults = await Exam.find({
        'participants.user': req.user._id,
        'participants.status': 'completed'
      }).sort({ updatedAt: -1 }).limit(3);

      schedules.forEach(schedule => {
        const completedTasks = schedule.tasks.filter(t => t.status === 'completed').length;
        activities.push({
          type: 'Tasks Completed',
          description: `Completed ${completedTasks} tasks this week`,
          time: schedule.updatedAt,
          icon: 'CheckCircle'
        });
      });

      examResults.forEach(exam => {
        const participant = exam.participants.find(p => p.user.toString() === req.user._id.toString());
        activities.push({
          type: 'Exam Completed',
          description: `${exam.title} - Score: ${participant.score}/${exam.totalMarks}`,
          time: participant.endTime,
          icon: 'BookOpen'
        });
      });
    }

    // Sort activities by time and limit
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    
    res.json(activities.slice(0, 10));
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get upcoming tasks
router.get('/upcoming-tasks', authenticateToken, async (req, res) => {
  try {
    const tasks = [];

    if (req.user.role === 'admin') {
      // Get upcoming system events
      const upcomingExams = await Exam.find({
        scheduledDate: { $gte: new Date() },
        status: { $in: ['scheduled', 'active'] }
      }).sort({ scheduledDate: 1 }).limit(5);

      upcomingExams.forEach(exam => {
        tasks.push({
          title: exam.title,
          date: exam.scheduledDate,
          participants: exam.participants.length,
          type: 'exam',
          priority: 'high'
        });
      });

      const activeSchedules = await Schedule.find({
        status: 'active',
        week: { $gte: new Date() }
      }).populate('intern', 'name').limit(3);

      activeSchedules.forEach(schedule => {
        tasks.push({
          title: `Weekly Schedule - ${schedule.intern.name}`,
          date: schedule.week,
          participants: 1,
          type: 'schedule',
          priority: 'medium'
        });
      });

    } else if (req.user.role === 'mentor') {
      // Get mentor's upcoming tasks
      const upcomingSessions = await MentorMatch.find({
        mentor: req.user._id,
        status: 'active'
      }).populate('mentee', 'name');

      upcomingSessions.forEach(match => {
        const nextSession = match.sessions
          .filter(s => s.status === 'scheduled' && s.date >= new Date())
          .sort((a, b) => a.date - b.date)[0];

        if (nextSession) {
          tasks.push({
            title: `Mentoring Session - ${match.mentee.name}`,
            date: nextSession.date,
            participants: 1,
            type: 'session',
            priority: 'medium'
          });
        }
      });

      const schedulesToReview = await Schedule.find({
        mentor: req.user._id,
        status: 'active'
      }).populate('intern', 'name').limit(3);

      schedulesToReview.forEach(schedule => {
        tasks.push({
          title: `Review Schedule - ${schedule.intern.name}`,
          date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
          participants: 1,
          type: 'review',
          priority: 'low'
        });
      });

    } else {
      // Get intern's upcoming tasks
      const upcomingExams = await Exam.find({
        'participants.user': req.user._id,
        scheduledDate: { $gte: new Date() },
        status: { $in: ['scheduled', 'active'] }
      }).sort({ scheduledDate: 1 }).limit(5);

      upcomingExams.forEach(exam => {
        tasks.push({
          title: exam.title,
          date: exam.scheduledDate,
          participants: 1,
          type: 'exam',
          priority: 'high'
        });
      });

      const activeSchedule = await Schedule.findOne({
        intern: req.user._id,
        status: 'active'
      });

      if (activeSchedule) {
        const pendingTasks = activeSchedule.tasks.filter(t => t.status === 'pending');
        pendingTasks.slice(0, 3).forEach(task => {
          tasks.push({
            title: task.title,
            date: new Date(), // Today
            participants: 1,
            type: 'task',
            priority: task.priority
          });
        });
      }
    }

    // Sort by date and priority
    tasks.sort((a, b) => {
      const dateComparison = new Date(a.date) - new Date(b.date);
      if (dateComparison !== 0) return dateComparison;
      
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    res.json(tasks.slice(0, 10));
  } catch (error) {
    console.error('Get upcoming tasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;