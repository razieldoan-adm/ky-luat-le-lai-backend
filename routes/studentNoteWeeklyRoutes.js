const express = require('express');
const router = express.Router();

const {
  getStudentNotes,
  createStudentNote,
  updateStudentNote,
  deleteStudentNote,
  convertRuleNotesToViolation,
} = require('../controllers/studentNoteWeeklyController');

router.get('/', getStudentNotes);
router.post('/', createStudentNote);
router.post('/:id/convert-rule', convertRuleNotesToViolation);
router.put('/:id/entries/:entryId', updateStudentNote);
router.delete('/:id/entries/:entryId', deleteStudentNote);

module.exports = router;
