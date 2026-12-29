const mongoose = require('mongoose');
const StudentNoteTemplate = require('../models/StudentNoteTemplate');
const Rule = require('../models/Rule');

// Lấy thông tin nội quy
const getRuleSnapshot = async (ruleId) => {
  if (!ruleId) return null;

  if (!mongoose.Types.ObjectId.isValid(ruleId)) {
    throw new Error('ID nội quy không hợp lệ');
  }

  const rule = await Rule.findById(ruleId);

  if (!rule || rule.active === false) {
    throw new Error('Nội quy không tồn tại hoặc đã bị khóa');
  }

  if (!rule.ruleCode || !rule.groupCode || !rule.title) {
    throw new Error('Nội quy thiếu mã nhóm, mã nội quy hoặc tiêu đề');
  }

  return {
    ruleId: rule._id,
    ruleCode: rule.ruleCode,
    groupCode: rule.groupCode,
    groupName: rule.groupName || '',
    ruleTitle: rule.title,
    rulePoint: Number(rule.point) || 0,
  };
};

// Lấy danh sách mẫu
exports.getTemplates = async (req, res) => {
  try {
    const filter = {};

    if (req.query.all !== 'true') {
      filter.active = true;
    }

    const templates = await StudentNoteTemplate.find(filter)
      .sort({ createdAt: -1 });

    res.json(templates);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Thêm mẫu
exports.createTemplate = async (req, res) => {
  try {
    const { content, ruleId } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập nội dung mẫu',
      });
    }

    const ruleSnapshot = await getRuleSnapshot(ruleId);

    const template = await StudentNoteTemplate.create({
      content: content.trim(),
      ...(ruleSnapshot || {
        ruleId: null,
        ruleCode: '',
        groupCode: '',
        groupName: '',
        ruleTitle: '',
        rulePoint: 0,
      }),
    });

    res.status(201).json({
      message: 'Đã thêm ghi chú mẫu',
      data: template,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// Chỉnh sửa mẫu
exports.updateTemplate = async (req, res) => {
  try {
    const { content, active, ruleId } = req.body;

    const updateData = {};

    if (typeof content === 'string') {
      if (!content.trim()) {
        return res.status(400).json({
          message: 'Nội dung mẫu không được để trống',
        });
      }

      updateData.content = content.trim();
    }

    if (typeof active === 'boolean') {
      updateData.active = active;
    }

    // Chỉ xử lý liên kết khi request có gửi ruleId.
    // ruleId = null hoặc '' nghĩa là bỏ liên kết.
    if (Object.prototype.hasOwnProperty.call(req.body, 'ruleId')) {
      if (ruleId === null || ruleId === '') {
        Object.assign(updateData, {
          ruleId: null,
          ruleCode: '',
          groupCode: '',
          groupName: '',
          ruleTitle: '',
          rulePoint: 0,
        });
      } else {
        const ruleSnapshot = await getRuleSnapshot(ruleId);
        Object.assign(updateData, ruleSnapshot);
      }
    }

    const updated = await StudentNoteTemplate.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return res.status(404).json({
        message: 'Không tìm thấy ghi chú mẫu',
      });
    }

    res.json({
      message: 'Đã cập nhật ghi chú mẫu',
      data: updated,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// Xóa mẫu
exports.deleteTemplate = async (req, res) => {
  try {
    const deleted = await StudentNoteTemplate.findByIdAndDelete(
      req.params.id
    );

    if (!deleted) {
      return res.status(404).json({
        message: 'Không tìm thấy ghi chú mẫu',
      });
    }

    res.json({
      message: 'Đã xóa ghi chú mẫu',
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
