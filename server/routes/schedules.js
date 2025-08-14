import express from 'express';
import Schedule from '../models/Schedule.js';
import User from '../models/User.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { startOfWeek, addDays } from 'date-fns';

const router = express.Router();

// Get schedules with optional filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { week, intern, mentor, status, page = 1, limit = 10 } = req.query;
    const query = {};
    
    if (week) {
      const weekStart = new Date(week);
      const weekEnd = addDays(weekStart, 6);
      query.week = { $gte: weekStart, $lte: weekEnd };
    }
    
    if (intern) {
      query.intern = intern;
    }
    
    if (mentor) {
      query.mentor = mentor;
    }
    
    if (status) {
      query.status = status;
    }

    // If user is intern, only show their schedules
    if (req.user.role === 'intern') {
      query.intern = req.user._id;
    }

    const schedules = await Schedule.find(query)
      .populate('intern', 'name email avatar')
      .populate('mentor', 'name email avatar')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ week: -1, createdAt: -1 });

    const total = await Schedule.countDocuments(query);

    res.json({
      schedules,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get schedules error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get schedule by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const schedule = await Schedule.findById(req.params.id)
      .populate('intern', 'name email avatar skills interests')
      .populate('mentor', 'name email avatar specialization');
    
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    // Check permissions
    if (req.user.role === 'intern' && schedule.intern._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(schedule);
  } catch (error) {
    console.error('Get schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new schedule
router.post('/', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const { internId, mentorId, week, tasks, notes } = req.body;
    
    // Validate intern exists
    const intern = await User.findById(internId);
    if (!intern || intern.role !== 'intern') {
      return res.status(400).json({ message: 'Invalid intern ID' });
    }

    // Validate mentor if provided
    if (mentorId) {
      const mentor = await User.findById(mentorId);
      if (!mentor || mentor.role !== 'mentor') {
        return res.status(400).json({ message: 'Invalid mentor ID' });
      }
    }

    // Check if schedule already exists for this week
    const weekStart = startOfWeek(new Date(week));
    const existingSchedule = await Schedule.findOne({
      intern: internId,
      week: weekStart
    });

    if (existingSchedule) {
      return res.status(400).json({ message: 'Schedule already exists for this week' });
    }

    const schedule = new Schedule({
      intern: internId,
      mentor: mentorId || req.user._id,
      week: weekStart,
      tasks: tasks || [],
      notes
    });

    await schedule.save();
    await schedule.populate('intern', 'name email avatar');
    await schedule.populate('mentor', 'name email avatar');

    res.status(201).json({
      message: 'Schedule created successfully',
      schedule
    });
  } catch (error) {
    console.error('Create schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update schedule
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { tasks, status, notes, feedback } = req.body;
    
    const schedule = await Schedule.findById(req.params.id);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    // Check permissions
    const canEdit = req.user.role === 'admin' || 
                   schedule.mentor?.toString() === req.user._id.toString() ||
                   (req.user.role === 'intern' && schedule.intern.toString() === req.user._id.toString());
    
    if (!canEdit) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update fields
    if (tasks) schedule.tasks = tasks;
    if (status) schedule.status = status;
    if (notes !== undefined) schedule.notes = notes;
    if (feedback !== undefined) schedule.feedback = feedback;

    await schedule.save();
    await schedule.populate('intern', 'name email avatar');
    await schedule.populate('mentor', 'name email avatar');

    res.json({
      message: 'Schedule updated successfully',
      schedule
    });
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update task status
router.patch('/:id/tasks/:taskId', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const { id, taskId } = req.params;
    
    const schedule = await Schedule.findById(id);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const task = schedule.tasks.id(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check permissions
    const canEdit = req.user.role === 'admin' || 
                   schedule.mentor?.toString() === req.user._id.toString() ||
                   (req.user.role === 'intern' && schedule.intern.toString() === req.user._id.toString());
    
    if (!canEdit) {
      return res.status(403).json({ message: 'Access denied' });
    }

    task.status = status;
    await schedule.save();

    res.json({
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete schedule
router.delete('/:id', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const schedule = await Schedule.findById(req.params.id);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    // Check permissions
    const canDelete = req.user.role === 'admin' || 
                     schedule.mentor?.toString() === req.user._id.toString();
    
    if (!canDelete) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Schedule.findByIdAndDelete(req.params.id);
    res.json({ message: 'Schedule deleted successfully' });
  } catch (error) {
    console.error('Delete schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// AI-powered schedule generation
router.post('/generate', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const { internId, week, preferences = {} } = req.body;
    
    const intern = await User.findById(internId);
    if (!intern || intern.role !== 'intern') {
      return res.status(400).json({ message: 'Invalid intern ID' });
    }

    // AI-powered task generation based on intern's skills and interests
    const generatedTasks = generateSmartTasks(intern, preferences);
    
    const weekStart = startOfWeek(new Date(week));
    const schedule = new Schedule({
      intern: internId,
      mentor: req.user._id,
      week: weekStart,
      tasks: generatedTasks,
      notes: 'AI-generated schedule based on learning profile'
    });

    await schedule.save();
    await schedule.populate('intern', 'name email avatar');

    res.status(201).json({
      message: 'AI-powered schedule generated successfully',
      schedule
    });
  } catch (error) {
    console.error('Generate schedule error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// AI task generation helper function
function generateSmartTasks(intern, preferences) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const tasks = [];
  
  // Base task templates based on skills and interests
  const taskTemplates = {
    'HTML': [
      { title: 'HTML Structure Practice', description: 'Build semantic HTML layouts', hours: 3 },
      { title: 'Form Development', description: 'Create interactive forms', hours: 2 }
    ],
    'CSS': [
      { title: 'CSS Styling', description: 'Advanced CSS techniques and responsive design', hours: 4 },
      { title: 'CSS Grid & Flexbox', description: 'Modern layout techniques', hours: 3 }
    ],
    'JavaScript': [
      { title: 'JavaScript Fundamentals', description: 'Variables, functions, and control structures', hours: 4 },
      { title: 'DOM Manipulation', description: 'Interactive web applications', hours: 3 }
    ],
    'React': [
      { title: 'React Components', description: 'Build reusable React components', hours: 4 },
      { title: 'State Management', description: 'Learn hooks and state handling', hours: 3 }
    ],
    'Node.js': [
      { title: 'Backend APIs', description: 'Create RESTful APIs with Node.js', hours: 5 },
      { title: 'Database Integration', description: 'Connect with MongoDB', hours: 4 }
    ]
  };

  // Generate tasks based on current skills and interests
  let taskIndex = 0;
  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    const skillsToUse = [...intern.skills, ...intern.interests];
    
    for (let j = 0; j < 2 && taskIndex < 8; j++) {
      const skill = skillsToUse[taskIndex % skillsToUse.length];
      const templates = taskTemplates[skill] || taskTemplates['JavaScript'];
      const template = templates[taskIndex % templates.length];
      
      tasks.push({
        title: template.title,
        description: template.description,
        day: day,
        hours: template.hours,
        status: 'pending',
        priority: j === 0 ? 'high' : 'medium',
        tags: [skill]
      });
      
      taskIndex++;
    }
  }

  return tasks;
}

export default router;