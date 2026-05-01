import { Router } from "express";
import { store, nextStudentId } from "../store";
import {
  CreateStudentBody,
  UpdateStudentBody,
  GetStudentParams,
  UpdateStudentParams,
  DeleteStudentParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/students", (_req, res) => {
  res.json(store.students);
});

router.post("/students", (req, res) => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const student = { id: nextStudentId(), ...parsed.data };
  store.students.push(student);
  res.status(201).json(student);
});

router.get("/students/:id", (req, res) => {
  const parsed = GetStudentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const student = store.students.find((s) => s.id === parsed.data.id);
  if (!student) { res.status(404).json({ error: "Not found" }); return; }
  res.json(student);
});

router.put("/students/:id", (req, res) => {
  const parParsed = UpdateStudentParams.safeParse({ id: Number(req.params.id) });
  if (!parParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateStudentBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: bodyParsed.error.flatten() }); return; }
  const idx = store.students.findIndex((s) => s.id === parParsed.data.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  store.students[idx] = { ...store.students[idx], ...bodyParsed.data };
  res.json(store.students[idx]);
});

router.delete("/students/:id", (req, res) => {
  const parsed = DeleteStudentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const idx = store.students.findIndex((s) => s.id === parsed.data.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  store.students.splice(idx, 1);
  store.grades = store.grades.filter((g) => g.studentId !== parsed.data.id);
  res.status(204).send();
});

export default router;
