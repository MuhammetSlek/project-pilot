const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
    },
    // Old slugs stay resolvable after a rename, so shared links keep working.
    slugHistory: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    tasks: [taskSchema],
  },
  { timestamps: true },
);

// A slug only needs to be unique within one user's projects.
projectSchema.index({ user: 1, slug: 1 }, { unique: true });

// Progress is derived rather than stored, so it can never drift from the tasks.
projectSchema.virtual('progress').get(function () {
  const total = this.tasks.length;
  const completed = this.tasks.filter((task) => task.completed).length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
});

projectSchema.set('toJSON', { virtuals: true });
projectSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Project', projectSchema);
