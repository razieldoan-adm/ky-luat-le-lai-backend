
const Setting = require('../models/Setting');

const toPlainSettings = (setting) => {
  const data = setting.toObject();

  if (data.maxClassAcademicScoresByGrade instanceof Map) {
    data.maxClassAcademicScoresByGrade = Object.fromEntries(
      data.maxClassAcademicScoresByGrade
    );
  }

  return data;
};

// Lấy cấu hình
exports.getSettings = async (req, res) => {
  try {
    let setting = await Setting.findOne();

    if (!setting) {
      setting = await Setting.create({});
    }

    res.json(toPlainSettings(setting));
  } catch (err) {
    console.error('Lỗi khi lấy settings:', err);
    res.status(500).json({
      message: 'Lỗi server khi lấy settings.',
    });
  }
};

// Cập nhật toàn bộ hoặc một phần cấu hình
exports.updateSettings = async (req, res) => {
  try {
    const update = { ...req.body };

    // Không cho phép cập nhật các trường ngoài cấu hình
    const allowedFields = [
      'maxConductScore',
      'backgroundImagePC',
      'backgroundImageMobile',
      'maxClassAcademicScoresByGrade',
      'minAcademicCountToRank',
      'disciplinePointDeduction',
      'maxWeeklyDisciplineScore',
      'classViolationLimit',
      'maxWeeklyAttendanceScore',
      'maxWeeklyHygieneScore',
      'limitGVCNHandling',
      'showLunarCalendar',
      'showCountdown',
      'showClock',
      'roles',
    ];

    const safeUpdate = {};

    allowedFields.forEach((field) => {
      if (update[field] !== undefined) {
        safeUpdate[field] = update[field];
      }
    });

    // Map được Mongoose hỗ trợ trực tiếp từ object
    const setting = await Setting.findOneAndUpdate(
      {},
      { $set: safeUpdate },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json(toPlainSettings(setting));
  } catch (err) {
    console.error('Lỗi khi cập nhật settings:', err);
    res.status(500).json({
      message: 'Lỗi server khi cập nhật settings.',
      error: err.message,
    });
  }
};

// API cập nhật riêng giới hạn xử lý kỷ luật
exports.updateSetting = async (req, res) => {
  try {
    const {
      limitGVCNHandling,
      classViolationLimit,
    } = req.body;

    const update = {};

    if (limitGVCNHandling !== undefined) {
      update.limitGVCNHandling = limitGVCNHandling;
    }

    if (classViolationLimit !== undefined) {
      update.classViolationLimit = classViolationLimit;
    }

    const setting = await Setting.findOneAndUpdate(
      {},
      { $set: update },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json({
      message: 'Cập nhật giới hạn xử lý kỷ luật thành công',
      setting: toPlainSettings(setting),
    });
  } catch (err) {
    console.error('Lỗi khi cập nhật setting:', err);
    res.status(500).json({
      message: 'Lỗi server',
      error: err.message,
    });
  }
};
