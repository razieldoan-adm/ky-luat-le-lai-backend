
const express = require('express');
const router = express.Router();

const {
  getStudentNotes,
  createStudentNote,
  updateStudentNote,
  deleteStudentNote,
} = require('../controllers/studentNoteWeeklyController');

router.get('/', getStudentNotes);
router.post('/', createStudentNote);

router.put('/:id/entries/:entryId', updateStudentNote);
router.delete('/:id/entries/:entryId', deleteStudentNote);

module.exports = router;
