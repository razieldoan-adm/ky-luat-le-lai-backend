
const express = require('express');
const router = express.Router();

const {
  getStudentNotes,
  createStudentNote,
  updateStudentNote,
  deleteStudentNote,
} = require('../controllers/studentNoteController');

// Lấy danh sách ghi chú theo tuần
router.get('/', getStudentNotes);

// Thêm ghi nhận cho học sinh
router.post('/', createStudentNote);

// Sửa một nội dung ghi nhận
router.put('/:id/entries/:entryId', updateStudentNote);

// Xóa một nội dung ghi nhận
router.delete('/:id/entries/:entryId', deleteStudentNote);

module.exports = router;
