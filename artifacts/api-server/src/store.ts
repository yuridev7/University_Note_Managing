export type Cycle = "licence" | "master";
export type CourseType = "jour" | "soir";

export interface Ue {
  id: number;
  name: string;
  code: string;
  cycle: Cycle;
  courseType: CourseType;
  coefficient: number;
}

export interface Student {
  id: number;
  firstName: string;
  lastName: string;
  cycle: Cycle;
  courseType: CourseType;
  matricule: string;
}

export interface Grade {
  id: number;
  studentId: number;
  ueId: number;
  value: number;
}

export interface Settings {
  passingGrade: number;
}

let ueIdCounter = 1;
let studentIdCounter = 1;
let gradeIdCounter = 1;

export const store: {
  ues: Ue[];
  students: Student[];
  grades: Grade[];
  settings: Settings;
} = {
  ues: [
    { id: ueIdCounter++, name: "Mathématiques Appliquées", code: "MAT101", cycle: "licence", courseType: "jour", coefficient: 3 },
    { id: ueIdCounter++, name: "Informatique Fondamentale", code: "INF101", cycle: "licence", courseType: "jour", coefficient: 4 },
    { id: ueIdCounter++, name: "Statistiques et Probabilités", code: "STAT201", cycle: "licence", courseType: "soir", coefficient: 2 },
    { id: ueIdCounter++, name: "Gestion de Projets Avancée", code: "GP501", cycle: "master", courseType: "jour", coefficient: 4 },
    { id: ueIdCounter++, name: "Économie Numérique", code: "ECO401", cycle: "master", courseType: "soir", coefficient: 3 },
  ],
  students: [
    { id: studentIdCounter++, firstName: "Aminata", lastName: "Diallo", cycle: "licence", courseType: "jour", matricule: "LIC2024001" },
    { id: studentIdCounter++, firstName: "Moussa", lastName: "Koné", cycle: "licence", courseType: "jour", matricule: "LIC2024002" },
    { id: studentIdCounter++, firstName: "Fatou", lastName: "Traoré", cycle: "licence", courseType: "soir", matricule: "LIC2024003" },
    { id: studentIdCounter++, firstName: "Ibrahim", lastName: "Coulibaly", cycle: "master", courseType: "jour", matricule: "MST2024001" },
    { id: studentIdCounter++, firstName: "Mariam", lastName: "Sylla", cycle: "master", courseType: "soir", matricule: "MST2024002" },
  ],
  grades: [],
  settings: { passingGrade: 10 },
};

// Seed some grades
const seedGrades = [
  { studentId: 1, ueId: 1, value: 14 },
  { studentId: 1, ueId: 2, value: 12 },
  { studentId: 2, ueId: 1, value: 8 },
  { studentId: 2, ueId: 2, value: 15 },
  { studentId: 3, ueId: 3, value: 11 },
  { studentId: 4, ueId: 4, value: 16 },
  { studentId: 5, ueId: 5, value: 7 },
];

for (const g of seedGrades) {
  store.grades.push({ id: gradeIdCounter++, ...g });
}

export function nextUeId() { return ueIdCounter++; }
export function nextStudentId() { return studentIdCounter++; }
export function nextGradeId() { return gradeIdCounter++; }
