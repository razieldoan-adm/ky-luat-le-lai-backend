const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const violationRoutes = require('./routes/violationRoutes');
const ruleRoutes = require('./routes/ruleRoutes');
const classRoutes = require('./routes/classRoutes');
const settingRoutes = require('./routes/settingRoutes');
const classAcademicScoreRoutes = require('./routes/classAcademicScoresRoutes');
const emulationRoutes = require('./routes/emulationRoutes')

const academicWeekRoutes = require('./routes/academicWeekRoutes');
const settingTimeRoutes = require('./routes/settingTimeRoutes');
const classViolationScoreRoutes = require('./routes/classViolationScoreRoutes');
const classHygieneScoreRoutes = require('./routes/classHygieneScoreRoutes');
const classAttendanceSummaryRoutes = require('./routes/classAttendanceSummaryRoutes');
const classLineUpSummaryRoutes = require('./routes/classLineUpSummaryRoutes');
const classWeeklyScoreRoutes = require('./routes/classWeeklyScoreRoutes');

const earlyLeaveStudentRoutes = require("./routes/earlyLeaveStudent.routes");

const studentConductScoreRoutes = require('./routes/studentConductScoreRoutes');
const studentMonthlyConductRoutes = require("./routes/studentMonthlyConductRoutes");

const googleDriveRoutes = require("./routes/googleDriveRoutes");

const auditLogRoutes = require("./routes/auditLogRoutes");

const studentAnnualConductRoutes = require("./routes/studentAnnualConductRoutes");

const studentRoutes = require('./routes/studentRoutes');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

const leaveApplicationRoutes = require('./routes/leaveApplicationRoutes');
const directLeaveRuleSettingRoutes = require('./routes/directLeaveRuleSettingRoutes');

const studentNoteRoutes = require('./routes/studentNoteRoutes');
const studentNoteTemplateRoutes = require('./routes/studentNoteTemplateRoutes');
const studentNoteWeeklyRoutes = require('./routes/studentNoteWeeklyRoutes');

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['https://thcslelai-kyluat.vercel.app'],
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

//API cần sử dụng
app.use('/api/violations', violationRoutes);
app.use('/api/rules',ruleRoutes);

app.use('/api/classes',classRoutes);
app.use('/api/settings',settingRoutes);

app.use('/api/academic-weeks', academicWeekRoutes);
app.use('/api/settingtime', settingTimeRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/userRoutes', userRoutes);

app.use('/api/class-academic-scores', classAcademicScoreRoutes);
app.use('/api/class-violation-scores', classViolationScoreRoutes);
app.use('/api/class-hygiene-scores', classHygieneScoreRoutes);
app.use('/api/class-attendance-summaries', classAttendanceSummaryRoutes);
app.use('/api/class-lineup-summaries', classLineUpSummaryRoutes);
app.use('/api/class-weekly-scores', classWeeklyScoreRoutes);
app.use('/api/class-rank', emulationRoutes);
app.use('/api/students',studentRoutes);
app.use('/api/student-notes', studentNoteRoutes);
app.use('/api/student-note-templates', studentNoteTemplateRoutes);
app.use("/api/early-leave/students", earlyLeaveStudentRoutes);
app.use('/api/student-conduct-scores', studentConductScoreRoutes);
app.use("/api/student-monthly-conduct", studentMonthlyConductRoutes);
app.use("/api/student-annual-conduct", studentAnnualConductRoutes);

app.use("/api/google-drive",googleDriveRoutes);
app.use("/api/audit-logs",auditLogRoutes);

app.use("/api/leave-applications", leaveApplicationRoutes);
app.use('/api/direct-leave-rules',directLeaveRuleSettingRoutes);

app.use('/api/student-notes-weekly', studentNoteWeeklyRoutes);
// Kết nối MongoDB
mongoose.connect(process.env.MONGO_URI, {
 
})
.then(() => {
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
})
.catch((err) => console.error('MongoDB connection error:', err));
