// Department → Branches mapping with program type and duration (semesters)
// Source: MITS Gwalior - Dept. & Branch.xlsx

export const departmentBranchMap = {
  "Architecture & Planning": [
    { id: "MUP", name: "Urban Planning", program: "MUP", semesters: 4, duration: "2 Years" },
    { id: "AR", name: "B. Arch.", program: "B.Arch", semesters: 10, duration: "5 Years" },
  ],
  "Centre for Artificial Intelligence": [
    { id: "AD", name: "Artificial Intelligence (AI) and Data Science", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "AM", name: "Artificial Intelligence and Machine Learning", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "AI", name: "Artificial Intelligence (AI)", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Centre For Computer Science And Business Management": [
    { id: "MB", name: "MBA", program: "MBA", semesters: 4, duration: "2 Years" },
    { id: "CB", name: "Computer Science and Business Systems", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Centre for Internet of Things": [
    { id: "EO", name: "EE (Internet of Things)", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "IO", name: "IT (Internet of Things (IoT))", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Chemical Engineering": [
    { id: "CM", name: "Chemical Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Civil Engineering": [
    { id: "CTM", name: "Construction Technology and Management", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "EN", name: "Environment Engineering", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "MTCTM", name: "Construction Technology & Management", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "CE", name: "Civil Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Computer Science and Engineering": [
    { id: "MTCS", name: "Computer Science and Engineering (M.Tech)", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "CA2", name: "MCA (2 Years)", program: "MCA-2Y", semesters: 4, duration: "2 Years" },
    { id: "CA3", name: "MCA (3 Years)", program: "MCA-3Y", semesters: 6, duration: "3 Years" },
    { id: "CS", name: "Computer Science and Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "CT", name: "Computer Science and Technology", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "CD", name: "Computer Science and Design", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Electrical Engineering": [
    { id: "MTISD", name: "Industrial Systems & Drives", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "EE", name: "Electrical Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "EC", name: "Electrical and Computer Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Electronics & Telecommunication": [
    { id: "ET", name: "Electronics and Telecommunications", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Electronics Engineering": [
    { id: "CN", name: "Communication Control and Networking", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "EL", name: "Electronics Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Information Technology": [
    { id: "MTIT", name: "Information Technology (M.Tech)", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "IR", name: "IT (Artificial Intelligence and Robotics)", program: "B.Tech", semesters: 8, duration: "4 Years" },
    { id: "IT", name: "Information Technology", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Mathematics and Computing": [
    { id: "MC", name: "Mathematics and Computing", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
  "Mechanical Engineering": [
    { id: "PE", name: "Production Engineering", program: "M.Tech", semesters: 4, duration: "2 Years" },
    { id: "ME", name: "Mechanical Engineering", program: "B.Tech", semesters: 8, duration: "4 Years" },
  ],
};

// All departments list
export const departments = Object.keys(departmentBranchMap);

// Flat branches list for backward compatibility
export const branches = [
  ...new Set(
    Object.values(departmentBranchMap)
      .flat()
      .map((b) => b.name)
  ),
];

// Helper: get branch info by branch name
export const getBranchInfo = (branchName) => {
  for (const [dept, branchList] of Object.entries(departmentBranchMap)) {
    const found = branchList.find((b) => b.name === branchName);
    if (found) return { ...found, department: dept };
  }
  return null;
};

// Helper: get branches for a given department
export const getBranchesForDept = (department) => {
  return departmentBranchMap[department] || [];
};

// Helper: get department for a given branch name
export const getDeptForBranch = (branchName) => {
  for (const [dept, branchList] of Object.entries(departmentBranchMap)) {
    if (branchList.find((b) => b.name === branchName)) return dept;
  }
  return null;
};

// Helper: get education type label from program
export const getProgramTypeLabel = (program) => {
  const map = {
    "B.Tech": "Bachelor of Technology",
    "M.Tech": "Master of Technology",
    "MBA": "Master of Business Administration",
    "MCA": "Master of Computer Applications",       // legacy / generic
    "MCA-2Y": "Master of Computer Applications (2 Years)",
    "MCA-3Y": "Master of Computer Applications (3 Years)",
    "B.Arch": "Bachelor of Architecture",
    "MUP": "Master of Urban Planning",
  };
  return map[program] || program;
};
