import { Router } from "express";
import { store, nextGradeId, computeAverage } from "../store";
import {
  CreateGradeBody,
  DeleteGradeParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/grades", (_req, res) => {
  res.json(store.grades);
});

router.post("/grades", (req, res) => {
  const parsed = CreateGradeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { studentId, ueId, note1, note2 } = parsed.data;
  const avg = computeAverage(note1, note2 ?? null);

  const existingIdx = store.grades.findIndex(
    (g) => g.studentId === studentId && g.ueId === ueId
  );
  if (existingIdx !== -1) {
    store.grades[existingIdx] = {
      ...store.grades[existingIdx],
      note1,
      note2: note2 ?? null,
      value: avg,
    };
    res.status(201).json(store.grades[existingIdx]);
    return;
  }
  const grade = { id: nextGradeId(), studentId, ueId, note1, note2: note2 ?? null, value: avg };
  store.grades.push(grade);
  res.status(201).json(grade);
});

router.delete("/grades/:id", (req, res) => {
  const parsed = DeleteGradeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const idx = store.grades.findIndex((g) => g.id === parsed.data.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  store.grades.splice(idx, 1);
  res.status(204).send();
});

export default router;
