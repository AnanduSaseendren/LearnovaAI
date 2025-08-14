import mongoose from 'mongoose';

const mentorMatchSchema = new mongoose.Schema({
  mentor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mentee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  matchScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'cancelled'],
    default: 'pending'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  matchingCriteria: {
    skillMatch: {
      type: Number,
      default: 0
    },
    availabilityMatch: {
      type: Number,
      default: 0
    },
    experienceMatch: {
      type: Number,
      default: 0
    },
    timezoneMatch: {
      type: Number,
      default: 0
    },
    personalityMatch: {
      type: Number,
      default: 0
    }
  },
  sessions: [{
    date: {
      type: Date,
      required: true
    },
    duration: {
      type: Number, // in minutes
      required: true
    },
    topic: {
      type: String,
      trim: true
    },
    notes: {
      type: String,
      trim: true
    },
    mentorFeedback: {
      type: String,
      trim: true
    },
    menteeFeedback: {
      type: String,
      trim: true
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled', 'no-show'],
      default: 'scheduled'
    }
  }],
  goals: [{
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    deadline: Date,
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed', 'cancelled'],
      default: 'pending'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  }],
  progress: {
    overallRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    skillsImproved: [{
      skill: String,
      beforeLevel: {
        type: Number,
        min: 1,
        max: 10
      },
      currentLevel: {
        type: Number,
        min: 1,
        max: 10
      }
    }],
    milestonesAchieved: [{
      title: String,
      description: String,
      achievedDate: Date
    }],
    totalSessions: {
      type: Number,
      default: 0
    },
    totalHours: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Update progress before saving
mentorMatchSchema.pre('save', function(next) {
  const completedSessions = this.sessions.filter(s => s.status === 'completed');
  this.progress.totalSessions = completedSessions.length;
  this.progress.totalHours = completedSessions.reduce((total, s) => total + s.duration, 0) / 60;
  
  if (completedSessions.length > 0) {
    const totalRating = completedSessions
      .filter(s => s.rating)
      .reduce((sum, s) => sum + s.rating, 0);
    const ratedSessions = completedSessions.filter(s => s.rating).length;
    
    if (ratedSessions > 0) {
      this.progress.overallRating = totalRating / ratedSessions;
    }
  }
  
  next();
});

export default mongoose.model('MentorMatch', mentorMatchSchema);