
const mongoose = require('mongoose');

const studentNoteSchema = new mongoose.Schema(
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
    },

    weekNumber: {
      type: Number,
      required: true,
    },

    entries: [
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
    ],
  },
  { timestamps: true }
);

// Mỗi học sinh chỉ có một hồ sơ ghi chú trong một tuần
studentNoteSchema.index(
  {
    studentId: 1,
    academicYear: 1,
    weekNumber: 1,
  },
  { unique: true }
);

module.exports = mongoose.model('StudentNote', studentNoteSchema);
