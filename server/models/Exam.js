import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'short-answer', 'essay'],
    default: 'multiple-choice'
  },
  options: [{
    type: String,
    trim: true
  }],
  correctAnswer: {
    type: mongoose.Schema.Types.Mixed, // Can be number (for MCQ) or string (for text answers)
    required: true
  },
  marks: {
    type: Number,
    required: true,
    min: 1
  },
  explanation: {
    type: String,
    trim: true
  }
});

const examSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [questionSchema],
  duration: {
    type: Number,
    required: true, // in minutes
    min: 5
  },
  totalMarks: {
    type: Number,
    required: true
  },
  passingMarks: {
    type: Number,
    required: true
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'active', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    status: {
      type: String,
      enum: ['registered', 'started', 'completed', 'absent'],
      default: 'registered'
    },
    startTime: Date,
    endTime: Date,
    score: {
      type: Number,
      default: 0
    },
    answers: [{
      questionId: mongoose.Schema.Types.ObjectId,
      answer: mongoose.Schema.Types.Mixed,
      isCorrect: Boolean,
      timeTaken: Number // in seconds
    }],
    violations: [{
      type: String,
      timestamp: Date,
      description: String
    }]
  }],
  settings: {
    randomizeQuestions: {
      type: Boolean,
      default: false
    },
    randomizeOptions: {
      type: Boolean,
      default: false
    },
    showResults: {
      type: Boolean,
      default: true
    },
    allowReview: {
      type: Boolean,
      default: true
    },
    proctoring: {
      type: Boolean,
      default: false
    },
    timeLimit: {
      type: Boolean,
      default: true
    }
  },
  analytics: {
    averageScore: {
      type: Number,
      default: 0
    },
    passRate: {
      type: Number,
      default: 0
    },
    totalAttempts: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Calculate analytics before saving
examSchema.pre('save', function(next) {
  const completedParticipants = this.participants.filter(p => p.status === 'completed');
  const totalParticipants = this.participants.length;
  
  if (completedParticipants.length > 0) {
    // Calculate average score
    const totalScore = completedParticipants.reduce((sum, p) => sum + p.score, 0);
    this.analytics.averageScore = totalScore / completedParticipants.length;
    
    // Calculate pass rate
    const passedCount = completedParticipants.filter(p => p.score >= this.passingMarks).length;
    this.analytics.passRate = (passedCount / completedParticipants.length) * 100;
    
    // Calculate completion rate
    this.analytics.completionRate = (completedParticipants.length / totalParticipants) * 100;
  }
  
  this.analytics.totalAttempts = totalParticipants;
  this.totalMarks = this.questions.reduce((total, q) => total + q.marks, 0);
  
  next();
});

export default mongoose.model('Exam', examSchema);