import mongoose from 'mongoose';

const leaderboardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'overall'],
    required: true
  },
  periodDate: {
    type: Date,
    required: true
  },
  scores: {
    examScore: {
      type: Number,
      default: 0
    },
    assignmentScore: {
      type: Number,
      default: 0
    },
    participationScore: {
      type: Number,
      default: 0
    },
    consistencyScore: {
      type: Number,
      default: 0
    },
    totalScore: {
      type: Number,
      default: 0
    }
  },
  metrics: {
    examsCompleted: {
      type: Number,
      default: 0
    },
    averageExamScore: {
      type: Number,
      default: 0
    },
    assignmentsCompleted: {
      type: Number,
      default: 0
    },
    streakDays: {
      type: Number,
      default: 0
    },
    hoursStudied: {
      type: Number,
      default: 0
    },
    skillsImproved: {
      type: Number,
      default: 0
    }
  },
  rank: {
    type: Number,
    default: 0
  },
  previousRank: {
    type: Number,
    default: 0
  },
  rankChange: {
    type: Number,
    default: 0
  },
  badges: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    icon: String,
    color: String,
    earnedDate: {
      type: Date,
      default: Date.now
    }
  }],
  achievements: [{
    title: String,
    description: String,
    points: Number,
    achievedDate: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Calculate total score before saving
leaderboardSchema.pre('save', function(next) {
  const weights = {
    examScore: 0.4,
    assignmentScore: 0.3,
    participationScore: 0.2,
    consistencyScore: 0.1
  };
  
  this.scores.totalScore = 
    (this.scores.examScore * weights.examScore) +
    (this.scores.assignmentScore * weights.assignmentScore) +
    (this.scores.participationScore * weights.participationScore) +
    (this.scores.consistencyScore * weights.consistencyScore);
  
  // Calculate rank change
  this.rankChange = this.previousRank - this.rank;
  
  next();
});

// Compound index for efficient queries
leaderboardSchema.index({ period: 1, periodDate: 1, rank: 1 });
leaderboardSchema.index({ user: 1, period: 1, periodDate: 1 }, { unique: true });

export default mongoose.model('Leaderboard', leaderboardSchema);