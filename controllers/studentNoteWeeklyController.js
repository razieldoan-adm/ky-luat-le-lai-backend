
const StudentNoteWeekly = require('../models/StudentNoteWeekly');
const Student = require('../models/Student');

// Kiểm tra ngày YYYY-MM-DD
const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Kiểm tra thông tin tuần
const validateWeek = (academicYear, weekNumber, date) => {
  if (!academicYear || !String(academicYear).trim()) {
    throw new Error('Thiếu năm học');
  }

  const week = Number(weekNumber);

  if (!Number.isInteger(week) || week < 1) {
    throw new Error('Tuần không hợp lệ');
  }

  if (!isValidDate(date)) {
    throw new Error('Ngày ghi nhận không hợp lệ');
  }
};

// Lấy thông tin học sinh
const getStudents = async (studentIds) => {
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error('Vui lòng chọn ít nhất một học sinh');
  }

  const uniqueIds = [...new Set(studentIds.map(String))];

  const students = await Student.find({
    _id: { $in: uniqueIds },
  }).select('_id name className');

  if (students.length !== uniqueIds.length) {
    throw new Error('Có học sinh không tồn tại trong hệ thống');
  }

  return uniqueIds.map((id) => {
    const student = students.find(
      (s) => s._id.toString() === id
    );

    return {
      studentId: student._id,
      studentName: student.name,
      className: student.className,
    };
  });
};

// GET: Lấy ghi chú theo tuần
exports.getStudentNotes = async (req, res) => {
  try {
    const { academicYear, weekNumber, keyword } = req.query;

    if (!academicYear || !weekNumber) {
      return res.status(400).json({
        message: 'Vui lòng chọn năm học và tuần',
      });
    }

    const filter = {
      academicYear: String(academicYear),
      weekNumber: Number(weekNumber),
    };

    let notes = await StudentNoteWeekly.find(filter)
      .sort({ className: 1, studentName: 1 })
      .lean();

    if (keyword && String(keyword).trim()) {
      const search = String(keyword).trim().toLowerCase();

      notes = notes.filter((item) =>
        item.studentName.toLowerCase().includes(search) ||
        item.className.toLowerCase().includes(search) ||
        item.entries.some((entry) =>
          entry.content.toLowerCase().includes(search)
        )
      );
    }

    res.json(notes);
  } catch (error) {
    console.error('getStudentNotes:', error);

    res.status(500).json({
      message: 'Lỗi lấy danh sách ghi chú',
      error: error.message,
    });
  }
};

// POST: Thêm ghi nhận cho một hoặc nhiều học sinh
exports.createStudentNote = async (req, res) => {
  try {
    const {
      studentIds,
      note,
      date,
      academicYear,
      weekNumber,
    } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập nội dung ghi chú',
      });
    }

    validateWeek(academicYear, weekNumber, date);

    const students = await getStudents(studentIds);
    const week = Number(weekNumber);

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
              entries: {
                date,
                content: note.trim(),
              },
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

    res.status(201).json({
      message: 'Đã lưu ghi nhận thành công',
      data: results,
    });
  } catch (error) {
    console.error('createStudentNote:', error);

    res.status(400).json({
      message:
        error.code === 11000
          ? 'Dữ liệu học sinh trong tuần đang được cập nhật, vui lòng thử lại'
          : error.message,
    });
  }
};

// PUT: Sửa một nội dung ghi nhận
exports.updateStudentNote = async (req, res) => {
  try {
    const { id, entryId } = req.params;
    const { note, date } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({
        message: 'Nội dung ghi chú không được để trống',
      });
    }

    if (date && !isValidDate(date)) {
      return res.status(400).json({
        message: 'Ngày ghi nhận không hợp lệ',
      });
    }

    const item = await StudentNoteWeekly.findById(id);

    if (!item) {
      return res.status(404).json({
        message: 'Không tìm thấy hồ sơ học sinh',
      });
    }

    const entry = item.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        message: 'Không tìm thấy nội dung ghi nhận',
      });
    }

    entry.content = note.trim();

    if (date) {
      entry.date = date;
    }

    await item.save();

    res.json({
      message: 'Đã cập nhật ghi nhận',
      data: item,
    });
  } catch (error) {
    console.error('updateStudentNote:', error);

    res.status(400).json({
      message: error.message,
    });
  }
};

// DELETE: Xóa một nội dung ghi nhận
exports.deleteStudentNote = async (req, res) => {
  try {
    const { id, entryId } = req.params;

    const item = await StudentNoteWeekly.findById(id);

    if (!item) {
      return res.status(404).json({
        message: 'Không tìm thấy hồ sơ học sinh',
      });
    }

    const entry = item.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        message: 'Không tìm thấy nội dung ghi nhận',
      });
    }

    entry.deleteOne();

    if (item.entries.length === 0) {
      await item.deleteOne();
    } else {
      await item.save();
    }

    res.json({
      message: 'Đã xóa nội dung ghi nhận',
    });
  } catch (error) {
    console.error('deleteStudentNote:', error);

    res.status(500).json({
      message: error.message,
    });
  }
};
