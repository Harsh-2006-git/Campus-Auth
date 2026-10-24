import mongoose from 'mongoose';

const academicSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  admissionDetails: {
    enrollmentNumber: String,
    admissionNumber: String,
    admissionDate: Date,
    courseName: String,
    branch: String,
    academicYear: String,
    semester: String,
    session: String,
    modeOfAdmission: String,
    entranceExamRank: String,
    quota: String
  },
  academicHistory: {
    tenth: {
      schoolName: String,
      board: String,
      percentage: String
    },
    twelfth: {
      schoolName: String,
      board: String,
      percentage: String
    },
    diploma: {
      schoolName: String,
      percentage: String
    }
  },
  education: [{
    degreeType: String,
    programme: String,
    stream: String,
    department: String,
    institution: String,
    from: String,
    to: String,
    duration: String,
    semesters: Number,
    gpa: String
  }]
}, {
  timestamps: true
});

const StudentAcademic = mongoose.model('StudentAcademic', academicSchema);
export default StudentAcademic;
