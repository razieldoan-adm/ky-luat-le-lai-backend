const mongoose = require('mongoose');

const noteEntrySchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    content: { type: String, required: true, trim: true },

    // Liên kết nội quy là tùy chọn. Ghi chú cũ được mặc định không liên kết.
    ruleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rule',
      default: null,
    },
    ruleCode: { type: String, default: '', trim: true, uppercase: true },
    groupCode: { type: String, default: '', trim: true, uppercase: true },
    groupName: { type: String, default: '', trim: true },
    ruleTitle: { type: String, default: '', trim: true },
    rulePoint: { type: Number, default: 0 },

    // Đánh dấu để một nhóm ghi nhận không thể chuyển thành vi phạm hai lần.
    violationCreated: { type: Boolean, default: false },
    violationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Violation',
      default: null,
    },
    convertedAt: { type: Date, default: null },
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
    studentName: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    academicYear: { type: String, required: true, trim: true },
    weekNumber: { type: Number, required: true, min: 1 },
    entries: { type: [noteEntrySchema], default: [] },
  },
  { timestamps: true }
);

studentNoteWeeklySchema.index(
  { studentId: 1, academicYear: 1, weekNumber: 1 },
  { unique: true }
);

module.exports = mongoose.models.StudentNoteWeekly ||
  mongoose.model('StudentNoteWeekly', studentNoteWeeklySchema);
