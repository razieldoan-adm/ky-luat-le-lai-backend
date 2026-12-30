const mongoose = require('mongoose');
const StudentNoteWeekly = require('../models/StudentNoteWeekly');
const StudentNoteTemplate = require('../models/StudentNoteTemplate');
const Student = require('../models/Student');
const Rule = require('../models/Rule');
const Violation = require('../models/Violation');
const violationController = require('./violationController');

const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
};

const validateWeek = (academicYear, weekNumber, date) => {
  if (!academicYear || !String(academicYear).trim()) throw new Error('Thiếu năm học');
  const week = Number(weekNumber);
  if (!Number.isInteger(week) || week < 1) throw new Error('Tuần không hợp lệ');
  if (!isValidDate(date)) throw new Error('Ngày ghi nhận không hợp lệ');
};

const getStudents = async (studentIds) => {
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error('Vui lòng chọn ít nhất một học sinh');
  }
  const uniqueIds = [...new Set(studentIds.map(String))];
  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new Error('Mã học sinh không hợp lệ');
  }
  const students = await Student.find({ _id: { $in: uniqueIds } }).select('_id name className');
  if (students.length !== uniqueIds.length) throw new Error('Có học sinh không tồn tại trong hệ thống');
  return uniqueIds.map((id) => {
    const student = students.find((s) => s._id.toString() === id);
    return { studentId: student._id, studentName: student.name, className: student.className };
  });
};

// Lấy rule từ DB, không tin các mã nhóm/mã lỗi do client tự gửi.
const getRuleSnapshot = async (ruleId) => {
  if (!ruleId) return null;
  if (!mongoose.isValidObjectId(ruleId)) throw new Error('Nội quy được chọn không hợp lệ');
  const rule = await Rule.findById(ruleId).lean();
  if (!rule || rule.active === false) throw new Error('Nội quy không tồn tại hoặc đã ngừng áp dụng');
  if (!rule.ruleCode || !rule.groupCode) throw new Error('Nội quy thiếu mã nhóm hoặc mã nội quy');
  return {
    ruleId: rule._id,
    ruleCode: String(rule.ruleCode).trim().toUpperCase(),
    groupCode: String(rule.groupCode).trim().toUpperCase(),
    groupName: String(rule.groupName || '').trim(),
    ruleTitle: String(rule.title || '').trim(),
    rulePoint: Number(rule.point) || 0,
  };
};

exports.getStudentNotes = async (req, res) => {
  try {
    const { academicYear, weekNumber, keyword } = req.query;
    if (!academicYear || !weekNumber || !Number.isInteger(Number(weekNumber)) || Number(weekNumber) < 1) {
      return res.status(400).json({ message: 'Vui lòng chọn năm học và tuần hợp lệ' });
    }
    const filter = { academicYear: String(academicYear), weekNumber: Number(weekNumber) };
    let notes = await StudentNoteWeekly.find(filter).sort({ className: 1, studentName: 1 }).lean();
    if (keyword && String(keyword).trim()) {
      const search = String(keyword).trim().toLowerCase();
      notes = notes.filter((item) =>
        item.studentName.toLowerCase().includes(search) ||
        item.className.toLowerCase().includes(search) ||
        item.entries.some((entry) => entry.content.toLowerCase().includes(search) ||
          String(entry.ruleCode || '').toLowerCase().includes(search) ||
          String(entry.ruleTitle || '').toLowerCase().includes(search))
      );
    }
    return res.json(notes);
  } catch (error) {
    console.error('getStudentNotes:', error);
    return res.status(500).json({ message: 'Lỗi lấy danh sách ghi chú', error: error.message });
  }
};


exports.createStudentNote = async (req, res) => {
  try {
    const {
      studentIds,
      note,
      date,
      academicYear,
      weekNumber,
      templateId,
      ruleId,
    } = req.body;

    if (!note || !String(note).trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập nội dung ghi chú',
      });
    }

    validateWeek(academicYear, weekNumber, date);

    // Lấy nội quy từ ghi chú mẫu.
    let selectedRuleId = ruleId || null;

    if (templateId) {
      if (!mongoose.isValidObjectId(templateId)) {
        return res.status(400).json({
          message: 'Mã ghi chú mẫu không hợp lệ',
        });
      }

      const template = await StudentNoteTemplate
        .findById(templateId)
        .lean();

      if (!template || template.active === false) {
        return res.status(400).json({
          message: 'Ghi chú mẫu không tồn tại hoặc đã ngừng sử dụng',
        });
      }

      selectedRuleId = template.ruleId || null;
    }

    // Lấy thông tin học sinh và nội quy.
    const [students, ruleSnapshot] = await Promise.all([
      getStudents(studentIds),
      selectedRuleId
        ? getRuleSnapshot(selectedRuleId)
        : Promise.resolve(null),
    ]);

    const week = Number(weekNumber);

    // Tạo nội dung ghi nhận kèm nội quy.
    const entry = {
      date,
      content: String(note).trim(),
      ...(ruleSnapshot || {}),
      violationCreated: false,
      violationId: null,
      convertedAt: null,
    };

    const results = await Promise.all(
      students.map((student) =>
        StudentNoteWeekly.findOneAndUpdate(
          {
            studentId: student.studentId,
            academicYear: String(academicYear).trim(),
            weekNumber: week,
          },
          {
            $setOnInsert: {
              studentName: student.studentName,
              className: student.className,
            },
            $push: {
              entries: entry,
            },
          },
          {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        )
      )
    );

    return res.status(201).json({
      message: 'Đã lưu ghi nhận thành công',
      data: results,
    });

  } catch (error) {
    console.error('createStudentNote:', error);

    return res.status(400).json({
      message: error.code === 11000
        ? 'Dữ liệu học sinh trong tuần đang được cập nhật, vui lòng thử lại'
        : error.message,
    });
  }
};


// Chuyển đúng 3 ghi chú chưa chuyển, cùng học sinh + nội quy + tuần,
// qua chính controller tạo vi phạm hiện tại để giữ audit log và cập nhật hạnh kiểm.
exports.convertRuleNotesToViolation = async (req, res) => {
  let reservedEntryIds = [];
  let weeklyId = null;
  let violationWasCreated = false;
  let attemptedViolationTime = null;
  let itemForConversion = null;
  let snapshotForConversion = null;
  try {
    const { id } = req.params;
    const { ruleId } = req.body;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(ruleId)) {
      return res.status(400).json({ message: 'Mã ghi chú hoặc nội quy không hợp lệ' });
    }

    const item = await StudentNoteWeekly.findById(id);
    if (!item) return res.status(404).json({ message: 'Không tìm thấy hồ sơ học sinh' });

    itemForConversion = item;
    const linkedEntries = item.entries
      .filter((entry) => String(entry.ruleId || '') === String(ruleId) && !entry.violationCreated)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)) ||
        new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

    if (linkedEntries.length < 3) {
      return res.status(400).json({
        message: `Nội quy này mới có ${linkedEntries.length}/3 ghi chú chưa chuyển trong tuần.`,
      });
    }

    // Mỗi lần chuyển lấy đúng 3 ghi chú cũ nhất. Đánh dấu trước bằng một update
    // có điều kiện để hai yêu cầu đồng thời không thể cùng lấy một nhóm ghi chú.
    reservedEntryIds = linkedEntries.slice(0, 3).map((entry) => entry._id);
    weeklyId = item._id;
    const reserveResult = await StudentNoteWeekly.updateOne(
      {
        _id: item._id,
        entries: {
          $all: reservedEntryIds.map((entryId) => ({
            $elemMatch: { _id: entryId, ruleId, violationCreated: { $ne: true } },
          })),
        },
      },
      { $set: { 'entries.$[entry].violationCreated': true } },
      {
        arrayFilters: [{
          'entry._id': { $in: reservedEntryIds },
          'entry.ruleId': ruleId,
          'entry.violationCreated': { $ne: true },
        }],
      }
    );

    if (!reserveResult.modifiedCount) {
      return res.status(409).json({ message: 'Các ghi chú vừa được xử lý ở thao tác khác. Vui lòng tải lại.' });
    }

    const snapshot = await getRuleSnapshot(ruleId);
    snapshotForConversion = snapshot;
    if (!snapshot) throw new Error('Không tìm thấy nội quy được liên kết');
    if (!snapshot.ruleTitle) throw new Error('Nội quy chưa có tên để tạo vi phạm');

    // Dùng lại controller hiện hữu. Giữ nguyên req gốc để createAuditLog đọc được
    // thông tin người đăng nhập; chỉ thay body trong thời gian gọi và khôi phục ngay.
    const originalBody = req.body;
    attemptedViolationTime = new Date();
    const violationReqBody = {
      name: item.studentName,
      className: item.className,
      description: snapshot.ruleTitle,
      ruleCode: snapshot.ruleCode,
      groupCode: snapshot.groupCode,
      academicYear: item.academicYear,
      weekNumber: item.weekNumber,
      time: attemptedViolationTime,
    };
    const proxyRes = {
      statusCode: 200,
      payload: null,
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.payload = payload; return this; },
    };

    try {
      req.body = violationReqBody;
      await violationController.createViolation(req, proxyRes);
    } finally {
      req.body = originalBody;
    }

    let createdViolation = proxyRes.payload?.violation || null;
    if (proxyRes.statusCode < 200 || proxyRes.statusCode >= 300 || !createdViolation?._id) {
      // createViolation có thể đã lưu Violation rồi mới lỗi ở audit/điểm hạnh kiểm.
      // Tra cứu theo timestamp duy nhất để không mở khóa và tạo trùng trong lần bấm sau.
      createdViolation = await Violation.findOne({
        name: String(item.studentName || '').trim().toLowerCase(),
        className: String(item.className || '').trim().toUpperCase(),
        description: snapshot.ruleTitle,
        ruleCode: snapshot.ruleCode,
        groupCode: snapshot.groupCode,
        academicYear: String(item.academicYear).trim(),
        weekNumber: Number(item.weekNumber),
        time: attemptedViolationTime,
      });
      if (!createdViolation) {
        const detail = proxyRes.payload?.detail || proxyRes.payload?.error || 'Không thể tạo vi phạm';
        throw new Error(detail);
      }
      // Violation đã tồn tại; bảo đảm điểm hạnh kiểm được tính lại nếu lần gọi
      // controller trước đó lỗi sau bước lưu Violation.
      if (violationController.updateStudentConductScore) {
        await violationController.updateStudentConductScore(
          item.studentName, item.className, item.academicYear, item.weekNumber
        );
      }
    }

    violationWasCreated = true;
    const violationId = createdViolation._id;
    await StudentNoteWeekly.updateOne(
      { _id: weeklyId },
      {
        $set: {
          'entries.$[entry].violationId': violationId,
          'entries.$[entry].convertedAt': new Date(),
          'entries.$[entry].violationCreated': true,
        },
      },
      { arrayFilters: [{ 'entry._id': { $in: reservedEntryIds } }] }
    );

    return res.status(201).json({
      message: 'Đã chuyển 3 ghi chú thành một vi phạm.',
      violation: createdViolation,
      conductScore: proxyRes.payload?.conductScore,
      convertedEntryIds: reservedEntryIds,
    });
  } catch (error) {
    // Nếu chưa tạo được Violation, giải phóng các ghi chú đã được giữ chỗ.
    // Nếu controller đã tạo Violation nhưng lỗi ở bước trả kết quả, giữ khóa để
    // tránh tạo trùng; trường hợp này cần kiểm tra log backend trước khi xử lý lại.
    if (!violationWasCreated && weeklyId && reservedEntryIds.length) {
      try {
        await StudentNoteWeekly.updateOne(
          { _id: weeklyId },
          { $set: { 'entries.$[entry].violationCreated': false } },
          { arrayFilters: [{ 'entry._id': { $in: reservedEntryIds }, 'entry.violationId': null }] }
        );
      } catch (rollbackError) {
        console.error('Không thể hoàn tác giữ chỗ ghi chú:', rollbackError);
      }
    }
    console.error('convertRuleNotesToViolation:', error);
    return res.status(400).json({ message: error.message || 'Không thể chuyển ghi chú thành vi phạm' });
  }
};

exports.updateStudentNote = async (req, res) => {
  try {
    const { id, entryId } = req.params;
    const { note, date } = req.body;
    if (!note || !String(note).trim()) return res.status(400).json({ message: 'Nội dung ghi chú không được để trống' });
    if (date && !isValidDate(date)) return res.status(400).json({ message: 'Ngày ghi nhận không hợp lệ' });
    const item = await StudentNoteWeekly.findById(id);
    if (!item) return res.status(404).json({ message: 'Không tìm thấy hồ sơ học sinh' });
    const entry = item.entries.id(entryId);
    if (!entry) return res.status(404).json({ message: 'Không tìm thấy nội dung ghi nhận' });
    if (entry.violationCreated) return res.status(409).json({ message: 'Ghi nhận đã chuyển thành vi phạm, không thể sửa nội dung nữa' });
    entry.content = String(note).trim();
    if (date) entry.date = date;
    // Cố ý không thay đổi ruleId/ruleCode/groupCode khi sửa nội dung.
    await item.save();
    return res.json({ message: 'Đã cập nhật ghi nhận', data: item });
  } catch (error) {
    console.error('updateStudentNote:', error);
    return res.status(400).json({ message: error.message });
  }
};

exports.deleteStudentNote = async (req, res) => {
  try {
    const { id, entryId } = req.params;
    const item = await StudentNoteWeekly.findById(id);
    if (!item) return res.status(404).json({ message: 'Không tìm thấy hồ sơ học sinh' });
    const entry = item.entries.id(entryId);
    if (!entry) return res.status(404).json({ message: 'Không tìm thấy nội dung ghi nhận' });
    if (entry.violationCreated) return res.status(409).json({ message: 'Ghi nhận đã chuyển thành vi phạm, không thể xóa' });
    entry.deleteOne();
    if (item.entries.length === 0) await item.deleteOne();
    else await item.save();
    return res.json({ message: 'Đã xóa nội dung ghi nhận' });
  } catch (error) {
    console.error('deleteStudentNote:', error);
    return res.status(500).json({ message: error.message });
  }
};
