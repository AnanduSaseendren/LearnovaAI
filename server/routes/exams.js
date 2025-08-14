import express from 'express';
import Exam from '../models/Exam.js';
import User from '../models/User.js';
import { authenticateToken, authorize } from '../middleware/auth.js';
import { io } from '../server.js';

const router = express.Router();

// Get exams with optional filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, subject, page = 1, limit = 10 } = req.query;
    const query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (subject) {
      query.subject = { $regex: subject, $options: 'i' };
    }

    const exams = await Exam.find(query)
      .populate('instructor', 'name email')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ scheduledDate: -1 });

    // Add participant count and completion info
    const examsWithStats = exams.map(exam => ({
      ...exam.toObject(),
      participants: exam.participants.length,
      completed: exam.participants.filter(p => p.status === 'completed').length,
      questions: exam.questions.length
    }));

    const total = await Exam.countDocuments(query);

    res.json({
      exams: examsWithStats,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get exams error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get active exams for monitoring
router.get('/active', authenticateToken, async (req, res) => {
  try {
    const activeExams = await Exam.find({ status: 'active' })
      .populate('instructor', 'name email')
      .select('title participants status scheduledDate duration');

    const examsWithStats = activeExams.map(exam => {
      const now = new Date();
      const examStart = new Date(exam.scheduledDate);
      const examEnd = new Date(examStart.getTime() + exam.duration * 60000);
      const timeRemaining = Math.max(0, Math.floor((examEnd - now) / 60000));

      return {
        ...exam.toObject(),
        participants: exam.participants.length,
        completed: exam.participants.filter(p => p.status === 'completed').length,
        timeRemaining,
        proctoring: {
          violations: exam.participants.reduce((sum, p) => sum + p.violations.length, 0),
          flaggedSubmissions: exam.participants.filter(p => p.violations.length > 0).length
        }
      };
    });

    res.json(examsWithStats);
  } catch (error) {
    console.error('Get active exams error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get exam by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('instructor', 'name email avatar')
      .populate('participants.user', 'name email avatar');
    
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Hide correct answers from non-instructors during active exam
    let examData = exam.toObject();
    if (req.user.role !== 'admin' && exam.status === 'active') {
      examData.questions = examData.questions.map(q => ({
        ...q,
        correctAnswer: undefined,
        explanation: undefined
      }));
    }

    res.json(examData);
  } catch (error) {
    console.error('Get exam error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new exam
router.post('/', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const {
      title,
      description,
      subject,
      questions,
      duration,
      scheduledDate,
      settings = {}
    } = req.body;

    const exam = new Exam({
      title,
      description,
      subject,
      instructor: req.user._id,
      questions,
      duration,
      scheduledDate,
      settings
    });

    await exam.save();
    await exam.populate('instructor', 'name email');

    res.status(201).json({
      message: 'Exam created successfully',
      exam
    });
  } catch (error) {
    console.error('Create exam error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update exam
router.put('/:id', authenticateToken, authorize('admin', 'mentor'), async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Check permissions
    if (req.user.role !== 'admin' && exam.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Don't allow updates to active or completed exams
    if (exam.status === 'active' || exam.status === 'completed') {
      return res.status(400).json({ message: 'Cannot update active or completed exam' });
    }

    const {
      title,
      description,
      subject,
      questions,
      duration,
      scheduledDate,
      settings
    } = req.body;

    Object.assign(exam, {
      title: title || exam.title,
      description: description || exam.description,
      subject: subject || exam.subject,
      questions: questions || exam.questions,
      duration: duration || exam.duration,
      scheduledDate: scheduledDate || exam.scheduledDate,
      settings: { ...exam.settings, ...settings }
    });

    await exam.save();

    res.json({
      message: 'Exam updated successfully',
      exam
    });
  } catch (error) {
    console.error('Update exam error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Start exam (for students)
router.post('/:id/start', authenticateToken, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    if (exam.status !== 'scheduled' && exam.status !== 'active') {
      return res.status(400).json({ message: 'Exam is not available' });
    }

    // Check if user is already registered
    let participant = exam.participants.find(p => p.user.toString() === req.user._id.toString());
    
    if (!participant) {
      // Auto-register user
      participant = {
        user: req.user._id,
        status: 'registered'
      };
      exam.participants.push(participant);
    }

    if (participant.status === 'completed') {
      return res.status(400).json({ message: 'You have already completed this exam' });
    }

    // Start the exam
    participant.status = 'started';
    participant.startTime = new Date();

    // Update exam status to active if this is the first participant
    if (exam.status === 'scheduled') {
      exam.status = 'active';
    }

    await exam.save();

    // Emit real-time update
    io.to(`exam_${exam._id}`).emit('participant_started', {
      userId: req.user._id,
      userName: req.user.name
    });

    res.json({
      message: 'Exam started successfully',
      examId: exam._id,
      startTime: participant.startTime,
      duration: exam.duration
    });
  } catch (error) {
    console.error('Start exam error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit exam answers
router.post('/:id/submit', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body;
    const exam = await Exam.findById(req.params.id);
    
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const participant = exam.participants.find(p => p.user.toString() === req.user._id.toString());
    if (!participant || participant.status !== 'started') {
      return res.status(400).json({ message: 'Exam not started or already completed' });
    }

    // Calculate score
    let score = 0;
    const processedAnswers = answers.map((answer, index) => {
      const question = exam.questions[index];
      const isCorrect = checkAnswer(question, answer.answer);
      
      if (isCorrect) {
        score += question.marks;
      }

      return {
        questionId: question._id,
        answer: answer.answer,
        isCorrect,
        timeTaken: answer.timeTaken || 0
      };
    });

    // Update participant
    participant.status = 'completed';
    participant.endTime = new Date();
    participant.score = score;
    participant.answers = processedAnswers;

    await exam.save();

    // Emit real-time update
    io.to(`exam_${exam._id}`).emit('participant_completed', {
      userId: req.user._id,
      userName: req.user.name,
      score
    });

    res.json({
      message: 'Exam submitted successfully',
      score,
      totalMarks: exam.totalMarks,
      passed: score >= exam.passingMarks
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Report violation
router.post('/:id/violation', authenticateToken, async (req, res) => {
  try {
    const { type, description } = req.body;
    const exam = await Exam.findById(req.params.id);
    
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const participant = exam.participants.find(p => p.user.toString() === req.user._id.toString());
    if (!participant) {
      return res.status(400).json({ message: 'Not registered for this exam' });
    }

    participant.violations.push({
      type,
      description,
      timestamp: new Date()
    });

    await exam.save();

    // Emit real-time alert to instructors
    io.to(`exam_${exam._id}`).emit('violation_reported', {
      userId: req.user._id,
      userName: req.user.name,
      type,
      description
    });

    res.json({ message: 'Violation reported' });
  } catch (error) {
    console.error('Report violation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get exam results
router.get('/:id/results', authenticateToken, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('participants.user', 'name email avatar');
    
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    // Check permissions
    const canViewResults = req.user.role === 'admin' || 
                          exam.instructor.toString() === req.user._id.toString() ||
                          exam.participants.some(p => p.user._id.toString() === req.user._id.toString());
    
    if (!canViewResults) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let results = {
      exam: {
        title: exam.title,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        duration: exam.duration
      },
      analytics: exam.analytics,
      participants: []
    };

    // If user is a participant, only show their results
    if (req.user.role === 'intern') {
      const userParticipant = exam.participants.find(p => p.user._id.toString() === req.user._id.toString());
      if (userParticipant && userParticipant.status === 'completed') {
        results.participants = [userParticipant];
      }
    } else {
      // Show all results for instructors/admins
      results.participants = exam.participants.filter(p => p.status === 'completed');
    }

    res.json(results);
  } catch (error) {
    console.error('Get exam results error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to check answers
function checkAnswer(question, userAnswer) {
  switch (question.type) {
    case 'multiple-choice':
      return question.correctAnswer === userAnswer;
    case 'true-false':
      return question.correctAnswer === userAnswer;
    case 'short-answer':
      return question.correctAnswer.toLowerCase().trim() === userAnswer.toLowerCase().trim();
    default:
      return false;
  }
}

export default router;