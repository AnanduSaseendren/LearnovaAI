import express from 'express';
import Leaderboard from '../models/Leaderboard.js';
import User from '../models/User.js';
import Exam from '../models/Exam.js';
import { authenticateToken } from '../middleware/auth.js';
import { startOfWeek, startOfMonth, endOfWeek, endOfMonth } from 'date-fns';

const router = express.Router();

// Get leaderboard by period
router.get('/:period', authenticateToken, async (req, res) => {
  try {
    const { period } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    if (!['daily', 'weekly', 'monthly', 'overall'].includes(period)) {
      return res.status(400).json({ message: 'Invalid period' });
    }

    let periodDate;
    switch (period) {
      case 'daily':
        periodDate = new Date();
        periodDate.setHours(0, 0, 0, 0);
        break;
      case 'weekly':
        periodDate = startOfWeek(new Date());
        break;
      case 'monthly':
        periodDate = startOfMonth(new Date());
        break;
      case 'overall':
        periodDate = new Date('2020-01-01'); // Far back date for overall
        break;
    }

    const leaderboard = await Leaderboard.find({
      period,
      periodDate: period === 'overall' ? { $gte: periodDate } : periodDate,
      isActive: true
    })
    .populate('user', 'name email avatar role')
    .sort({ rank: 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    // If no data exists, generate it
    if (leaderboard.length === 0) {
      await generateLeaderboard(period, periodDate);
      
      const newLeaderboard = await Leaderboard.find({
        period,
        periodDate: period === 'overall' ? { $gte: periodDate } : periodDate,
        isActive: true
      })
      .populate('user', 'name email avatar role')
      .sort({ rank: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
      
      return res.json(newLeaderboard);
    }

    res.json(leaderboard);
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's leaderboard position
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { period = 'overall' } = req.query;
    
    let periodDate;
    switch (period) {
      case 'daily':
        periodDate = new Date();
        periodDate.setHours(0, 0, 0, 0);
        break;
      case 'weekly':
        periodDate = startOfWeek(new Date());
        break;
      case 'monthly':
        periodDate = startOfMonth(new Date());
        break;
      case 'overall':
        periodDate = new Date('2020-01-01');
        break;
    }

    const userLeaderboard = await Leaderboard.findOne({
      user: userId,
      period,
      periodDate: period === 'overall' ? { $gte: periodDate } : periodDate,
      isActive: true
    }).populate('user', 'name email avatar role');

    if (!userLeaderboard) {
      return res.status(404).json({ message: 'User not found in leaderboard' });
    }

    // Get surrounding users for context
    const surroundingUsers = await Leaderboard.find({
      period,
      periodDate: period === 'overall' ? { $gte: periodDate } : periodDate,
      isActive: true,
      rank: {
        $gte: Math.max(1, userLeaderboard.rank - 2),
        $lte: userLeaderboard.rank + 2
      }
    })
    .populate('user', 'name email avatar role')
    .sort({ rank: 1 });

    res.json({
      user: userLeaderboard,
      surrounding: surroundingUsers
    });
  } catch (error) {
    console.error('Get user leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update leaderboard (admin only)
router.post('/update/:period', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { period } = req.params;
    
    if (!['daily', 'weekly', 'monthly', 'overall'].includes(period)) {
      return res.status(400).json({ message: 'Invalid period' });
    }

    let periodDate;
    switch (period) {
      case 'daily':
        periodDate = new Date();
        periodDate.setHours(0, 0, 0, 0);
        break;
      case 'weekly':
        periodDate = startOfWeek(new Date());
        break;
      case 'monthly':
        periodDate = startOfMonth(new Date());
        break;
      case 'overall':
        periodDate = new Date('2020-01-01');
        break;
    }

    await generateLeaderboard(period, periodDate);

    res.json({ message: `${period} leaderboard updated successfully` });
  } catch (error) {
    console.error('Update leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate leaderboard data
async function generateLeaderboard(period, periodDate) {
  try {
    console.log(`Generating ${period} leaderboard for ${periodDate}`);

    // Get all active interns
    const interns = await User.find({ role: 'intern', isActive: true });

    // Calculate scores for each intern
    const leaderboardData = await Promise.all(
      interns.map(async (intern) => {
        const scores = await calculateUserScores(intern._id, period, periodDate);
        return {
          user: intern._id,
          period,
          periodDate,
          scores,
          metrics: await calculateUserMetrics(intern._id, period, periodDate),
          badges: await generateBadges(intern._id, scores),
          achievements: await generateAchievements(intern._id, scores)
        };
      })
    );

    // Sort by total score and assign ranks
    leaderboardData.sort((a, b) => b.scores.totalScore - a.scores.totalScore);

    // Clear existing data for this period
    await Leaderboard.deleteMany({ period, periodDate });

    // Save new leaderboard entries with ranks
    const leaderboardEntries = leaderboardData.map((entry, index) => ({
      ...entry,
      rank: index + 1,
      previousRank: index + 1, // Will be updated with actual previous rank logic
      rankChange: 0,
      isActive: true
    }));

    await Leaderboard.insertMany(leaderboardEntries);

    console.log(`${period} leaderboard generated with ${leaderboardEntries.length} entries`);
  } catch (error) {
    console.error('Generate leaderboard error:', error);
    throw error;
  }
}

// Calculate user scores
async function calculateUserScores(userId, period, periodDate) {
  let dateFilter = {};
  
  if (period !== 'overall') {
    switch (period) {
      case 'daily':
        const endOfDay = new Date(periodDate);
        endOfDay.setHours(23, 59, 59, 999);
        dateFilter = { $gte: periodDate, $lte: endOfDay };
        break;
      case 'weekly':
        dateFilter = { $gte: periodDate, $lte: endOfWeek(periodDate) };
        break;
      case 'monthly':
        dateFilter = { $gte: periodDate, $lte: endOfMonth(periodDate) };
        break;
    }
  } else {
    dateFilter = { $gte: periodDate };
  }

  // Get exam scores
  const examResults = await Exam.aggregate([
    { $unwind: '$participants' },
    {
      $match: {
        'participants.user': userId,
        'participants.status': 'completed',
        ...(period !== 'overall' && { updatedAt: dateFilter })
      }
    },
    {
      $group: {
        _id: null,
        avgScore: { $avg: '$participants.score' },
        totalScore: { $sum: '$participants.score' },
        count: { $sum: 1 }
      }
    }
  ]);

  const examScore = examResults[0]?.totalScore || 0;
  const avgExamScore = examResults[0]?.avgScore || 0;

  // Calculate other scores (mock data for now)
  const assignmentScore = examScore * 0.8; // Mock calculation
  const participationScore = Math.min(100, examResults[0]?.count * 10 || 0);
  const consistencyScore = calculateConsistencyScore(userId, period);

  return {
    examScore,
    assignmentScore,
    participationScore,
    consistencyScore,
    totalScore: 0 // Will be calculated by pre-save hook
  };
}

// Calculate user metrics
async function calculateUserMetrics(userId, period, periodDate) {
  let dateFilter = {};
  
  if (period !== 'overall') {
    switch (period) {
      case 'daily':
        const endOfDay = new Date(periodDate);
        endOfDay.setHours(23, 59, 59, 999);
        dateFilter = { $gte: periodDate, $lte: endOfDay };
        break;
      case 'weekly':
        dateFilter = { $gte: periodDate, $lte: endOfWeek(periodDate) };
        break;
      case 'monthly':
        dateFilter = { $gte: periodDate, $lte: endOfMonth(periodDate) };
        break;
    }
  } else {
    dateFilter = { $gte: periodDate };
  }

  // Get exam metrics
  const examMetrics = await Exam.aggregate([
    { $unwind: '$participants' },
    {
      $match: {
        'participants.user': userId,
        'participants.status': 'completed',
        ...(period !== 'overall' && { updatedAt: dateFilter })
      }
    },
    {
      $group: {
        _id: null,
        avgScore: { $avg: '$participants.score' },
        count: { $sum: 1 }
      }
    }
  ]);

  return {
    examsCompleted: examMetrics[0]?.count || 0,
    averageExamScore: examMetrics[0]?.avgScore || 0,
    assignmentsCompleted: Math.floor((examMetrics[0]?.count || 0) * 1.2), // Mock
    streakDays: Math.floor(Math.random() * 15) + 1, // Mock
    hoursStudied: Math.floor((examMetrics[0]?.count || 0) * 2.5), // Mock
    skillsImproved: Math.floor((examMetrics[0]?.count || 0) * 0.8) // Mock
  };
}

// Generate badges based on performance
async function generateBadges(userId, scores) {
  const badges = [];

  if (scores.examScore > 500) {
    badges.push({
      name: 'Top Performer',
      description: 'Exceptional exam performance',
      icon: 'trophy',
      color: 'gold'
    });
  }

  if (scores.consistencyScore > 80) {
    badges.push({
      name: 'Consistency Master',
      description: 'Consistent learning progress',
      icon: 'target',
      color: 'blue'
    });
  }

  if (scores.participationScore > 80) {
    badges.push({
      name: 'Active Learner',
      description: 'High participation in activities',
      icon: 'star',
      color: 'purple'
    });
  }

  return badges;
}

// Generate achievements
async function generateAchievements(userId, scores) {
  const achievements = [];

  if (scores.examScore > 1000) {
    achievements.push({
      title: 'High Achiever',
      description: 'Scored over 1000 points in exams',
      points: 100
    });
  }

  if (scores.totalScore > 800) {
    achievements.push({
      title: 'Well Rounded',
      description: 'Excellent performance across all areas',
      points: 150
    });
  }

  return achievements;
}

// Calculate consistency score (mock implementation)
function calculateConsistencyScore(userId, period) {
  // This would involve analyzing learning patterns, login frequency, etc.
  // For now, return a mock score
  return Math.floor(Math.random() * 40) + 60; // 60-100 range
}

export default router;