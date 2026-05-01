import { Router } from "express";
import { store, nextUeId } from "../store";
import {
  CreateUeBody,
  UpdateUeBody,
  GetUeParams,
  UpdateUeParams,
  DeleteUeParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/ues", (_req, res) => {
  res.json(store.ues);
});

router.post("/ues", (req, res) => {
  const parsed = CreateUeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const ue = { id: nextUeId(), ...parsed.data };
  store.ues.push(ue);
  res.status(201).json(ue);
});

router.get("/ues/:id", (req, res) => {
  const parsed = GetUeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const ue = store.ues.find((u) => u.id === parsed.data.id);
  if (!ue) { res.status(404).json({ error: "Not found" }); return; }
  res.json(ue);
});

router.put("/ues/:id", (req, res) => {
  const parParsed = UpdateUeParams.safeParse({ id: Number(req.params.id) });
  if (!parParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateUeBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: bodyParsed.error.flatten() }); return; }
  const idx = store.ues.findIndex((u) => u.id === parParsed.data.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  store.ues[idx] = { ...store.ues[idx], ...bodyParsed.data };
  res.json(store.ues[idx]);
});

router.delete("/ues/:id", (req, res) => {
  const parsed = DeleteUeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const idx = store.ues.findIndex((u) => u.id === parsed.data.id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  store.ues.splice(idx, 1);
  store.grades = store.grades.filter((g) => g.ueId !== parsed.data.id);
  res.status(204).send();
});

export default router;
