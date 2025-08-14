import express from 'express';
import MentorMatch from '../models/MentorMatch.js';
import User from '../models/User.js';
import { authenticateToken, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get mentor matches
router.get('/matches', authenticateToken, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};
    
    if (status) {
      query.status = status;
    }

    // Filter based on user role
    if (req.user.role === 'mentor') {
      query.mentor = req.user._id;
    } else if (req.user.role === 'intern') {
      query.mentee = req.user._id;
    }

    const matches = await MentorMatch.find(query)
      .populate('mentor', 'name email avatar specialization rating')
      .populate('mentee', 'name email avatar level goals')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await MentorMatch.countDocuments(query);

    res.json({
      matches,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get mentor matches error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create mentor-mentee match
router.post('/matches', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const { mentorId, menteeId } = req.body;
    
    // Validate mentor
    const mentor = await User.findById(mentorId);
    if (!mentor || mentor.role !== 'mentor') {
      return res.status(400).json({ message: 'Invalid mentor ID' });
    }

    // Validate mentee
    const mentee = await User.findById(menteeId);
    if (!mentee || mentee.role !== 'intern') {
      return res.status(400).json({ message: 'Invalid mentee ID' });
    }

    // Check if match already exists
    const existingMatch = await MentorMatch.findOne({
      mentor: mentorId,
      mentee: menteeId,
      status: { $in: ['pending', 'active'] }
    });

    if (existingMatch) {
      return res.status(400).json({ message: 'Match already exists' });
    }

    // Calculate match score
    const matchScore = calculateMatchScore(mentor, mentee);

    const match = new MentorMatch({
      mentor: mentorId,
      mentee: menteeId,
      matchScore,
      status: 'active',
      matchingCriteria: {
        skillMatch: calculateSkillMatch(mentor, mentee),
        availabilityMatch: 75, // Mock calculation
        experienceMatch: calculateExperienceMatch(mentor, mentee),
        timezoneMatch: mentor.timezone === mentee.timezone ? 100 : 50,
        personalityMatch: 80 // Mock calculation
      }
    });

    await match.save();
    
    // Update mentee's mentor reference
    mentee.mentorId = mentorId;
    await mentee.save();

    await match.populate('mentor', 'name email avatar specialization');
    await match.populate('mentee', 'name email avatar level goals');

    res.status(201).json({
      message: 'Mentor-mentee match created successfully',
      match
    });
  } catch (error) {
    console.error('Create mentor match error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get match suggestions for mentee
router.post('/suggest-matches/:menteeId', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const mentee = await User.findById(req.params.menteeId);
    if (!mentee || mentee.role !== 'intern') {
      return res.status(404).json({ message: 'Mentee not found' });
    }

    // Get available mentors
    const mentors = await User.find({
      role: 'mentor',
      availability: { $in: ['Available', 'Limited'] }
    }).select('-password');

    // Get current mentor assignments count
    const mentorCounts = await MentorMatch.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$mentor', count: { $sum: 1 } } }
    ]);

    const mentorCountMap = {};
    mentorCounts.forEach(item => {
      mentorCountMap[item._id.toString()] = item.count;
    });

    // Calculate match scores for each mentor
    const suggestions = mentors
      .filter(mentor => {
        const currentMentees = mentorCountMap[mentor._id.toString()] || 0;
        const maxMentees = 5; // Default max mentees per mentor
        return currentMentees < maxMentees;
      })
      .map(mentor => {
        const matchScore = calculateMatchScore(mentor, mentee);
        return {
          ...mentor.toObject(),
          matchScore,
          currentMentees: mentorCountMap[mentor._id.toString()] || 0,
          commonSkills: findCommonSkills(mentor, mentee),
          matchingCriteria: {
            skillMatch: calculateSkillMatch(mentor, mentee),
            availabilityMatch: mentor.availability === 'Available' ? 100 : 60,
            experienceMatch: calculateExperienceMatch(mentor, mentee),
            timezoneMatch: mentor.timezone === mentee.timezone ? 100 : 50
          }
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5); // Top 5 suggestions

    res.json(suggestions);
  } catch (error) {
    console.error('Get match suggestions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add session to match
router.post('/matches/:id/sessions', authenticateToken, async (req, res) => {
  try {
    const { date, duration, topic, notes } = req.body;
    
    const match = await MentorMatch.findById(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Check permissions
    const canAdd = match.mentor.toString() === req.user._id.toString() || 
                   match.mentee.toString() === req.user._id.toString();
    
    if (!canAdd) {
      return res.status(403).json({ message: 'Access denied' });
    }

    match.sessions.push({
      date: new Date(date),
      duration,
      topic,
      notes,
      status: 'scheduled'
    });

    await match.save();

    res.json({
      message: 'Session added successfully',
      match
    });
  } catch (error) {
    console.error('Add session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update session
router.put('/matches/:matchId/sessions/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { status, mentorFeedback, menteeFeedback, rating } = req.body;
    
    const match = await MentorMatch.findById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    const session = match.sessions.id(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check permissions
    const isMentor = match.mentor.toString() === req.user._id.toString();
    const isMentee = match.mentee.toString() === req.user._id.toString();
    
    if (!isMentor && !isMentee) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update session based on user role
    if (status) session.status = status;
    
    if (isMentor && mentorFeedback !== undefined) {
      session.mentorFeedback = mentorFeedback;
    }
    
    if (isMentee && menteeFeedback !== undefined) {
      session.menteeFeedback = menteeFeedback;
    }
    
    if (rating) session.rating = rating;

    await match.save();

    res.json({
      message: 'Session updated successfully',
      session
    });
  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add goal to match
router.post('/matches/:id/goals', authenticateToken, async (req, res) => {
  try {
    const { title, description, deadline, priority = 'medium' } = req.body;
    
    const match = await MentorMatch.findById(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Check permissions (only mentor can add goals)
    if (match.mentor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only mentors can add goals' });
    }

    match.goals.push({
      title,
      description,
      deadline: deadline ? new Date(deadline) : undefined,
      priority,
      status: 'pending'
    });

    await match.save();

    res.json({
      message: 'Goal added successfully',
      match
    });
  } catch (error) {
    console.error('Add goal error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions for matching algorithm
function calculateMatchScore(mentor, mentee) {
  let score = 0;
  
  // Skill matching (40% weight)
  const skillMatch = calculateSkillMatch(mentor, mentee);
  score += skillMatch * 0.4;
  
  // Experience matching (25% weight)
  const experienceMatch = calculateExperienceMatch(mentor, mentee);
  score += experienceMatch * 0.25;
  
  // Availability (20% weight)
  const availabilityScore = mentor.availability === 'Available' ? 100 : 
                           mentor.availability === 'Limited' ? 70 : 40;
  score += availabilityScore * 0.2;
  
  // Timezone matching (10% weight)
  const timezoneMatch = mentor.timezone === mentee.timezone ? 100 : 50;
  score += timezoneMatch * 0.1;
  
  // Rating bonus (5% weight)
  score += mentor.rating * 20 * 0.05;
  
  return Math.min(100, Math.round(score));
}

function calculateSkillMatch(mentor, mentee) {
  if (!mentor.skills || !mentee.interests) return 0;
  
  const mentorSkills = mentor.skills.map(s => s.toLowerCase());
  const menteeInterests = mentee.interests.map(i => i.toLowerCase());
  
  const matches = mentorSkills.filter(skill => 
    menteeInterests.some(interest => 
      interest.includes(skill) || skill.includes(interest)
    )
  );
  
  return Math.min(100, (matches.length / Math.max(mentorSkills.length, menteeInterests.length)) * 100);
}

function calculateExperienceMatch(mentor, mentee) {
  const experience = mentor.experience || 0;
  const level = mentee.level;
  
  if (level === 'Beginner' && experience >= 3) return 100;
  if (level === 'Intermediate' && experience >= 2) return 100;
  if (level === 'Advanced' && experience >= 5) return 100;
  
  return Math.max(50, experience * 20);
}

function findCommonSkills(mentor, mentee) {
  if (!mentor.skills || !mentee.interests) return [];
  
  const mentorSkills = mentor.skills.map(s => s.toLowerCase());
  const menteeInterests = mentee.interests.map(i => i.toLowerCase());
  
  return mentor.skills.filter(skill => 
    menteeInterests.some(interest => 
      interest.toLowerCase().includes(skill.toLowerCase()) || 
      skill.toLowerCase().includes(interest.toLowerCase())
    )
  );
}

export default router;