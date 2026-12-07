
const mongoose = require('mongoose');

const noteEntrySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const studentNoteWeeklySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },

    studentName: {
      type: String,
      required: true,
      trim: true,
    },

    className: {
      type: String,
      required: true,
      trim: true,
    },

    academicYear: {
      type: String,
      required: true,
      trim: true,
    },

    weekNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    entries: {
      type: [noteEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Mỗi học sinh chỉ có một hồ sơ trong một tuần của một năm học
studentNoteWeeklySchema.index(
  {
    studentId: 1,
    academicYear: 1,
    weekNumber: 1,
  },
  { unique: true }
);

module.exports = mongoose.model(
  'StudentNoteWeekly',
  studentNoteWeeklySchema
);
