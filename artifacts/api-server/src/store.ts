export type Cycle = "licence" | "master";
export type CourseType = "jour" | "soir";
export type Niveau = "L1" | "L2" | "L3" | "M1" | "M2";

export interface Ue {
  id: number;
  name: string;
  code: string;
  cycle: Cycle;
  courseType: CourseType;
  niveau: Niveau;
  credit: number;
}

export interface Student {
  id: number;
  firstName: string;
  lastName: string;
  cycle: Cycle;
  courseType: CourseType;
  niveau: Niveau;
  matricule: string;
  parcours: string;
}

export interface Grade {
  id: number;
  studentId: number;
  ueId: number;
  devoir: number;
  examen: number;
  value: number;
}

export interface Settings {
  passingGrade: number;
}

export function computeFinalGrade(devoir: number, examen: number): number {
  return Math.round((devoir * 0.4 + examen * 0.6) * 100) / 100;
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
    { id: ueIdCounter++, name: "Mathématiques Appliquées",    code: "MAT101", cycle: "licence", courseType: "jour", niveau: "L1", credit: 3 },
    { id: ueIdCounter++, name: "Informatique Fondamentale",   code: "INF101", cycle: "licence", courseType: "jour", niveau: "L1", credit: 4 },
    { id: ueIdCounter++, name: "Algèbre Linéaire",            code: "ALG201", cycle: "licence", courseType: "jour", niveau: "L2", credit: 3 },
    { id: ueIdCounter++, name: "Statistiques et Probabilités",code: "STAT201",cycle: "licence", courseType: "soir", niveau: "L2", credit: 2 },
    { id: ueIdCounter++, name: "Base de Données",             code: "BDD301", cycle: "licence", courseType: "jour", niveau: "L3", credit: 4 },
    { id: ueIdCounter++, name: "Droit Commercial",            code: "DRT301", cycle: "licence", courseType: "soir", niveau: "L3", credit: 2 },
    { id: ueIdCounter++, name: "Gestion de Projets Avancée",  code: "GP501",  cycle: "master",  courseType: "jour", niveau: "M1", credit: 4 },
    { id: ueIdCounter++, name: "Économie Numérique",          code: "ECO401", cycle: "master",  courseType: "soir", niveau: "M1", credit: 3 },
    { id: ueIdCounter++, name: "Intelligence Artificielle",   code: "IA502",  cycle: "master",  courseType: "jour", niveau: "M2", credit: 5 },
    { id: ueIdCounter++, name: "Stratégie d'Entreprise",      code: "STR502", cycle: "master",  courseType: "soir", niveau: "M2", credit: 3 },
  ],
  students: [
    { id: studentIdCounter++, firstName: "Aminata",  lastName: "Diallo",    cycle: "licence", courseType: "jour", niveau: "L1", matricule: "L1J2024001", parcours: "CCA" },
    { id: studentIdCounter++, firstName: "Moussa",   lastName: "Koné",      cycle: "licence", courseType: "jour", niveau: "L1", matricule: "L1J2024002", parcours: "Gestion" },
    { id: studentIdCounter++, firstName: "Fatou",    lastName: "Traoré",    cycle: "licence", courseType: "soir", niveau: "L2", matricule: "L2S2024001", parcours: "Économie" },
    { id: studentIdCounter++, firstName: "Seydou",   lastName: "Coulibaly", cycle: "licence", courseType: "jour", niveau: "L2", matricule: "L2J2024001", parcours: "CCA" },
    { id: studentIdCounter++, firstName: "Aïcha",    lastName: "Bah",       cycle: "licence", courseType: "soir", niveau: "L3", matricule: "L3S2024001", parcours: "Économie" },
    { id: studentIdCounter++, firstName: "Omar",     lastName: "Diallo",    cycle: "licence", courseType: "jour", niveau: "L3", matricule: "L3J2024001", parcours: "Gestion" },
    { id: studentIdCounter++, firstName: "Ibrahim",  lastName: "Camara",    cycle: "master",  courseType: "jour", niveau: "M1", matricule: "M1J2024001", parcours: "Gestion" },
    { id: studentIdCounter++, firstName: "Mariam",   lastName: "Sylla",     cycle: "master",  courseType: "soir", niveau: "M1", matricule: "M1S2024001", parcours: "Économie" },
    { id: studentIdCounter++, firstName: "Kadiatou", lastName: "Barry",     cycle: "master",  courseType: "jour", niveau: "M2", matricule: "M2J2024001", parcours: "CCA" },
    { id: studentIdCounter++, firstName: "Mamadou",  lastName: "Baldé",     cycle: "master",  courseType: "soir", niveau: "M2", matricule: "M2S2024001", parcours: "Économie" },
  ],
  grades: [],
  settings: { passingGrade: 10 },
};

// Seed grades: devoir (40%) + examen (60%) → note finale
const seedGrades: Array<{ studentId: number; ueId: number; devoir: number; examen: number }> = [
  { studentId: 1, ueId: 1, devoir: 14, examen: 12 },
  { studentId: 1, ueId: 2, devoir: 12, examen: 15 },
  { studentId: 2, ueId: 1, devoir: 8,  examen: 6  },
  { studentId: 2, ueId: 2, devoir: 15, examen: 16 },
  { studentId: 3, ueId: 4, devoir: 11, examen: 10 },
  { studentId: 4, ueId: 3, devoir: 13, examen: 14 },
  { studentId: 4, ueId: 4, devoir: 9,  examen: 8  },
  { studentId: 5, ueId: 6, devoir: 10, examen: 11 },
  { studentId: 6, ueId: 5, devoir: 16, examen: 18 },
  { studentId: 6, ueId: 6, devoir: 7,  examen: 9  },
  { studentId: 7, ueId: 7, devoir: 16, examen: 17 },
  { studentId: 8, ueId: 8, devoir: 7,  examen: 5  },
  { studentId: 9, ueId: 9, devoir: 18, examen: 19 },
  { studentId: 10, ueId: 10, devoir: 8, examen: 7 },
];

for (const g of seedGrades) {
  store.grades.push({
    id: gradeIdCounter++,
    studentId: g.studentId,
    ueId: g.ueId,
    devoir: g.devoir,
    examen: g.examen,
    value: computeFinalGrade(g.devoir, g.examen),
  });
}

export function nextUeId() { return ueIdCounter++; }
export function nextStudentId() { return studentIdCounter++; }
export function nextGradeId() { return gradeIdCounter++; }
