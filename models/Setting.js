
const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  maxConductScore: {
    type: Number,
    default: 100,
  },

  backgroundImagePC: {
    type: String,
    default: '',
  },

  backgroundImageMobile: {
    type: String,
    default: '',
  },

  // Cấu hình lịch và giao diện Dashboard
  showLunarCalendar: {
    type: Boolean,
    default: true,
  },

  showCountdown: {
    type: Boolean,
    default: true,
  },

  showClock: {
    type: Boolean,
    default: true,
  },

  maxClassAcademicScoresByGrade: {
    type: Map,
    of: Number,
    default: {},
  },

  minAcademicCountToRank: {
    type: Number,
    default: 5,
  },

  // Điểm trừ xếp hàng và vệ sinh
  disciplinePointDeduction: {
    lineup: {
      type: Number,
      default: 10,
    },
    hygiene: {
      type: Number,
      default: 10,
    },
  },

  maxWeeklyDisciplineScore: {
    type: Number,
    default: 100,
  },

  classViolationLimit: {
    type: Number,
    default: 5,
  },

  maxWeeklyAttendanceScore: {
    type: Number,
    default: 100,
  },

  maxWeeklyHygieneScore: {
    type: Number,
    default: 100,
  },

  limitGVCNHandling: {
    type: Boolean,
    default: false,
  },

  roles: {
    type: [
      {
        role: {
          type: String,
          enum: ['student', 'teacher', 'admin'],
          required: true,
        },
        permissions: [String],
      },
    ],
    default: [],
  },
});

module.exports = mongoose.model('Setting', settingSchema);
