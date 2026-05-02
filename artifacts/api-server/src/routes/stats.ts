import { Router } from "express";
import { store } from "../store";

const router = Router();

router.get("/stats/summary", (_req, res) => {
  const { students, ues, grades, settings } = store;
  const allValues = grades.map((g) => g.value);
  const averageGrade = allValues.length > 0
    ? allValues.reduce((a, b) => a + b, 0) / allValues.length
    : 0;

  const studentAverages = students.map((s) => {
    const sg = grades.filter((g) => g.studentId === s.id);
    return sg.length > 0 ? sg.reduce((a, g) => a + g.value, 0) / sg.length : null;
  });
  const studentsWithGrades = studentAverages.filter((a) => a !== null) as number[];
  const passCount = studentsWithGrades.filter((a) => a >= settings.passingGrade).length;
  const passRate = studentsWithGrades.length > 0
    ? (passCount / studentsWithGrades.length) * 100
    : 0;

  res.json({
    totalStudents: students.length,
    totalUes: ues.length,
    totalGrades: grades.length,
    passRate: Math.round(passRate * 100) / 100,
    averageGrade: Math.round(averageGrade * 100) / 100,
  });
});

router.get("/stats/students", (_req, res) => {
  const { students, grades, settings } = store;
  const result = students.map((s) => {
    const sg = grades.filter((g) => g.studentId === s.id);
    const average = sg.length > 0
      ? sg.reduce((a, g) => a + g.value, 0) / sg.length
      : 0;
    return {
      studentId: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      cycle: s.cycle,
      courseType: s.courseType,
      niveau: s.niveau,
      matricule: s.matricule,
      parcours: s.parcours,
      average: Math.round(average * 100) / 100,
      gradeCount: sg.length,
      validated: sg.length > 0 && average >= settings.passingGrade,
    };
  });
  res.json(result);
});

router.get("/stats/ues", (_req, res) => {
  const { ues, grades, settings } = store;
  const result = ues.map((u) => {
    const ug = grades.filter((g) => g.ueId === u.id);
    const average = ug.length > 0
      ? ug.reduce((a, g) => a + g.value, 0) / ug.length
      : 0;
    const passCount = ug.filter((g) => g.value >= settings.passingGrade).length;
    const passRate = ug.length > 0 ? (passCount / ug.length) * 100 : 0;
    return {
      ueId: u.id,
      name: u.name,
      code: u.code,
      cycle: u.cycle,
      courseType: u.courseType,
      niveau: u.niveau,
      average: Math.round(average * 100) / 100,
      gradeCount: ug.length,
      passRate: Math.round(passRate * 100) / 100,
    };
  });
  res.json(result);
});

router.get("/settings", (_req, res) => {
  res.json(store.settings);
});

router.put("/settings", (req, res) => {
  const { passingGrade } = req.body;
  if (typeof passingGrade !== "number" || passingGrade < 0 || passingGrade > 20) {
    res.status(400).json({ error: "passingGrade must be a number between 0 and 20" });
    return;
  }
  store.settings.passingGrade = passingGrade;
  res.json(store.settings);
});

export default router;
