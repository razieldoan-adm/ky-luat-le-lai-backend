
const StudentNote = require('../models/StudentNote');
const Student = require('../models/Student');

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
    throw new Error('Có học sinh không tồn tại');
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

// Kiểm tra dữ liệu tuần
const validateWeek = (academicYear, weekNumber, date) => {
  if (!academicYear || !String(academicYear).trim()) {
    throw new Error('Thiếu năm học');
  }

  if (
    !Number.isInteger(Number(weekNumber)) ||
    Number(weekNumber) < 1
  ) {
    throw new Error('Tuần không hợp lệ');
  }

  if (
    !date ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(`${date}T00:00:00`))
  ) {
    throw new Error('Ngày ghi nhận không hợp lệ');
  }
};

// LẤY DANH SÁCH GHI CHÚ THEO TUẦN
exports.getStudentNotes = async (req, res) => {
  try {
    const {
      keyword,
      academicYear,
      weekNumber,
    } = req.query;

    if (!academicYear || !weekNumber) {
      return res.status(400).json({
        message: 'Vui lòng chọn năm học và tuần',
      });
    }

    const filter = {
      academicYear,
      weekNumber: Number(weekNumber),
    };

    let notes = await StudentNote.find(filter)
      .sort({ className: 1, studentName: 1 })
      .lean();

    if (keyword && keyword.trim()) {
      const search = keyword.trim();

      notes = notes.filter((item) => {
        return (
          item.studentName
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          item.className
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          item.entries.some((entry) =>
            entry.content
              .toLowerCase()
              .includes(search.toLowerCase())
          )
        );
      });
    }

    res.json(notes);
  } catch (error) {
    res.status(500).json({
      message: 'Lỗi lấy danh sách ghi chú',
      error: error.message,
    });
  }
};

// THÊM GHI NHẬN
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

    const results = await Promise.all(
      students.map(async (student) => {
        return StudentNote.findOneAndUpdate(
          {
            studentId: student.studentId,
            academicYear,
            weekNumber: Number(weekNumber),
          },
          {
            $setOnInsert: {
              studentName: student.studentName,
              className: student.className,
              academicYear,
              weekNumber: Number(weekNumber),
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
          }
        );
      })
    );

    res.status(201).json({
      message: 'Đã lưu ghi nhận thành công',
      data: results,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// SỬA MỘT NỘI DUNG GHI NHẬN
exports.updateStudentNote = async (req, res) => {
  try {
    const { note, date } = req.body;
    const { id, entryId } = req.params;

    if (!note || !note.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập nội dung',
      });
    }

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        message: 'Ngày không hợp lệ',
      });
    }

    const studentNote = await StudentNote.findById(id);

    if (!studentNote) {
      return res.status(404).json({
        message: 'Không tìm thấy ghi nhận',
      });
    }

    const entry = studentNote.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        message: 'Không tìm thấy nội dung ghi nhận',
      });
    }

    entry.content = note.trim();

    if (date) {
      entry.date = date;
    }

    await studentNote.save();

    res.json({
      message: 'Đã cập nhật ghi nhận',
      data: studentNote,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// XÓA MỘT NỘI DUNG GHI NHẬN
exports.deleteStudentNote = async (req, res) => {
  try {
    const { id, entryId } = req.params;

    const studentNote = await StudentNote.findById(id);

    if (!studentNote) {
      return res.status(404).json({
        message: 'Không tìm thấy ghi nhận',
      });
    }

    const entry = studentNote.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        message: 'Không tìm thấy nội dung ghi nhận',
      });
    }

    entry.deleteOne();

    // Không còn ghi nhận thì xóa hồ sơ tuần của học sinh
    if (studentNote.entries.length === 0) {
      await studentNote.deleteOne();
    } else {
      await studentNote.save();
    }

    res.json({
      message: 'Đã xóa nội dung ghi nhận',
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
