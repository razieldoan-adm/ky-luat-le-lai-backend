const mongoose = require('mongoose');

const studentNoteTemplateSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      trim: true,
    },

    active: {
      type: Boolean,
      default: true,
    },

    // Nội quy liên kết
    ruleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rule',
      default: null,
    },

    // Lưu thông tin nội quy để hiển thị
    ruleCode: {
      type: String,
      default: '',
    },
    groupCode: {
      type: String,
      default: '',
    },
    groupName: {
      type: String,
      default: '',
    },
    ruleTitle: {
      type: String,
      default: '',
    },
    rulePoint: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  'StudentNoteTemplate',
  studentNoteTemplateSchema
);
