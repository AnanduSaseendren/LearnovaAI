import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    required: true
  },
  startTime: {
    type: String,
    default: '09:00'
  },
  endTime: {
    type: String,
    default: '17:00'
  },
  hours: {
    type: Number,
    required: true,
    min: 1,
    max: 8
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  tags: [{
    type: String,
    trim: true
  }]
}, {
  _id: true
});

const scheduleSchema = new mongoose.Schema({
  intern: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mentor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  week: {
    type: Date,
    required: true
  },
  tasks: [taskSchema],
  status: {
    type: String,
    enum: ['draft', 'active', 'completed', 'cancelled'],
    default: 'active'
  },
  totalHours: {
    type: Number,
    default: 0
  },
  completedHours: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    trim: true
  },
  feedback: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Calculate total hours before saving
scheduleSchema.pre('save', function(next) {
  this.totalHours = this.tasks.reduce((total, task) => total + task.hours, 0);
  this.completedHours = this.tasks
    .filter(task => task.status === 'completed')
    .reduce((total, task) => total + task.hours, 0);
  next();
});

export default mongoose.model('Schedule', scheduleSchema);