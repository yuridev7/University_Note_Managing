import { useState, useEffect, useCallback } from "react";
import {
  useListGrades, useCreateGrade, useDeleteGrade,
  useListStudents, useListUes, useGetSettings,
  getListGradesQueryKey, getGetStudentStatsQueryKey,
  getGetUeStatsQueryKey, getGetStatsSummaryQueryKey,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, CheckCircle2, Loader2, Save, Trash2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { CYCLE_LABELS, TYPE_LABELS, NIVEAU_LABELS, getNiveauxForCycle, PARCOURS_SUGGESTIONS } from "@/lib/constants";

type RowState = {
  selected: boolean;
  devoir: string;
  examen: string;
  saving: boolean;
  existingGradeId?: number;
};

function computeFinal(devoir: string, examen: string): number | null {
  const d = parseFloat(devoir);
  const e = parseFloat(examen);
  if (isNaN(d) || isNaN(e) || d < 0 || d > 20 || e < 0 || e > 20) return null;
  return d * 0.4 + e * 0.6;
}

export default function Grades() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterCycle, setFilterCycle] = useState<string>("all");
  const [filterNiveau, setFilterNiveau] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterParcours, setFilterParcours] = useState<string>("all");
  const [selectedUeId, setSelectedUeId] = useState<number | null>(null);

  const { data: grades, isLoading: loadingGrades } = useListGrades();
  const { data: students, isLoading: loadingStudents } = useListStudents();
  const { data: ues, isLoading: loadingUes } = useListUes();
  const { data: settings } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });

  const createGrade = useCreateGrade();
  const deleteGrade = useDeleteGrade();

  const passingGrade = settings?.passingGrade ?? 10;

  const [rowStates, setRowStates] = useState<Record<number, RowState>>({});

  const selectedUe = ues?.find((u) => u.id === selectedUeId) ?? null;

  const eligibleStudents = selectedUe
    ? (students?.filter((s) => {
        if (s.cycle !== selectedUe.cycle || s.courseType !== selectedUe.courseType) return false;
        if (filterParcours !== "all" && s.parcours !== filterParcours) return false;
        return true;
      }) ?? [])
    : [];

  // Unique parcours from ALL eligible students for this UE (ignoring parcours filter)
  const parcoursForUe = selectedUe
    ? [...new Set(
        students
          ?.filter((s) => s.cycle === selectedUe.cycle && s.courseType === selectedUe.courseType)
          .map((s) => s.parcours)
          .filter(Boolean)
      )].sort()
    : [];

  const ueGrades = grades?.filter((g) => g.ueId === selectedUeId) ?? [];

  // Reset row states when UE changes
  useEffect(() => {
    if (!selectedUeId) { setRowStates({}); return; }
    const initial: Record<number, RowState> = {};
    eligibleStudents.forEach((s) => {
      const existing = ueGrades.find((g) => g.studentId === s.id);
      if (existing) {
        initial[s.id] = {
          selected: true,
          devoir: existing.devoir.toString(),
          examen: existing.examen.toString(),
          saving: false,
          existingGradeId: existing.id,
        };
      } else {
        initial[s.id] = { selected: false, devoir: "", examen: "", saving: false };
      }
    });
    setRowStates(initial);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUeId, grades, students]);

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
  }, [queryClient]);

  const setRow = (studentId: number, patch: Partial<RowState>) => {
    setRowStates((prev) => ({ ...prev, [studentId]: { ...prev[studentId], ...patch } }));
  };

  const handleSaveRow = async (studentId: number) => {
    const row = rowStates[studentId];
    if (!selectedUeId || !row) return;

    const d = parseFloat(row.devoir);
    const e = parseFloat(row.examen);
    if (isNaN(d) || isNaN(e) || d < 0 || d > 20 || e < 0 || e > 20) {
      toast({ title: "Erreur", description: "Les notes doivent être comprises entre 0 et 20.", variant: "destructive" });
      return;
    }

    setRow(studentId, { saving: true });

    // If existing grade, delete first then recreate (API has no PATCH on grades)
    if (row.existingGradeId) {
      await new Promise<void>((resolve, reject) => {
        deleteGrade.mutate({ id: row.existingGradeId! }, { onSuccess: () => resolve(), onError: reject });
      }).catch(() => {
        setRow(studentId, { saving: false });
        toast({ title: "Erreur", description: "Impossible de mettre à jour la note.", variant: "destructive" });
        return;
      });
    }

    createGrade.mutate(
      { data: { studentId, ueId: selectedUeId, devoir: d, examen: e } },
      {
        onSuccess: () => {
          invalidateAll();
          toast({ title: "Succès", description: "Note enregistrée." });
          setRow(studentId, { saving: false });
        },
        onError: () => {
          setRow(studentId, { saving: false });
          toast({ title: "Erreur", description: "Impossible d'enregistrer.", variant: "destructive" });
        },
      }
    );
  };

  const handleDeleteRow = (studentId: number) => {
    const row = rowStates[studentId];
    if (!row?.existingGradeId) return;
    setRow(studentId, { saving: true });
    deleteGrade.mutate({ id: row.existingGradeId }, {
      onSuccess: () => {
        invalidateAll();
        toast({ title: "Succès", description: "Note supprimée." });
        setRow(studentId, { selected: false, devoir: "", examen: "", saving: false, existingGradeId: undefined });
      },
      onError: () => {
        setRow(studentId, { saving: false });
      },
    });
  };

  const niveauxForCycle = filterCycle !== "all" ? getNiveauxForCycle(filterCycle) : ["L1", "L2", "L3", "M1", "M2"];

  const filteredUes = ues?.filter((u) => {
    if (filterCycle !== "all" && u.cycle !== filterCycle) return false;
    if (filterNiveau !== "all" && u.niveau !== filterNiveau) return false;
    if (filterType !== "all" && u.courseType !== filterType) return false;
    return true;
  }) ?? [];

  const composantsCount = eligibleStudents.filter((s) => rowStates[s.id]?.selected).length;
  const gradedCount = eligibleStudents.filter((s) => rowStates[s.id]?.existingGradeId).length;

  const isLoading = loadingGrades || loadingStudents || loadingUes;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Saisie des Notes</h1>
        <p className="text-muted-foreground mt-1">Sélectionnez une UE, désignez les composants, puis saisissez les notes.</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[300px_1fr] lg:grid-cols-[260px_1fr]">

        {/* ── Left: UE selector ── */}
        <div className="space-y-4">
          <Card className="sticky top-6">
            <CardHeader className="pb-3">
              <CardTitle className="font-serif text-base">Choix de l'UE</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {/* Filters */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground block">
                  Filtrer les étudiants
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Cycle</p>
                    <Select value={filterCycle} onValueChange={(v) => {
                      setFilterCycle(v); setFilterNiveau("all"); setSelectedUeId(null);
                    }}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous</SelectItem>
                        <SelectItem value="licence">Licence</SelectItem>
                        <SelectItem value="master">Master</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Type</p>
                    <Select value={filterType} onValueChange={(v) => {
                      setFilterType(v); setSelectedUeId(null);
                    }}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous</SelectItem>
                        <SelectItem value="jour">Jour</SelectItem>
                        <SelectItem value="soir">Soir</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-1">Niveau / Année</p>
                  <Select value={filterNiveau} onValueChange={(v) => {
                    setFilterNiveau(v); setSelectedUeId(null);
                  }}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les niveaux</SelectItem>
                      {niveauxForCycle.map((n) => (
                        <SelectItem key={n} value={n}>{NIVEAU_LABELS[n]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Parcours filter — applies to eligible students list */}
              {(parcoursForUe.length > 0 || !selectedUe) && (
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                    Parcours des composants
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button
                      onClick={() => setFilterParcours("all")}
                      className={`text-xs px-2 py-1 rounded border transition-colors ${
                        filterParcours === "all"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border text-foreground hover:bg-accent"
                      }`}
                    >
                      Tous
                    </button>
                    {(parcoursForUe.length > 0 ? parcoursForUe : PARCOURS_SUGGESTIONS.slice(0, 5)).map((p) => (
                      <button
                        key={p}
                        onClick={() => setFilterParcours(p)}
                        className={`text-xs px-2 py-1 rounded border transition-colors ${
                          filterParcours === p
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card border-border text-foreground hover:bg-accent"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* UE list */}
              <div className="border-t border-border pt-3 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                  Unités d'Enseignement
                </p>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-md" />)
                ) : filteredUes.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucune UE trouvée</p>
                ) : filteredUes.map((u) => {
                  const count = grades?.filter((g) => g.ueId === u.id).length ?? 0;
                  const isSelected = selectedUeId === u.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUeId(u.id)}
                      data-testid={`ue-item-${u.id}`}
                      className={`w-full text-left rounded-lg px-3 py-2.5 transition-all border text-sm ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-card hover:bg-accent border-transparent hover:border-border"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[13px]">{u.code}</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] py-0 px-1 ${isSelected ? "border-primary-foreground/40 text-primary-foreground" : ""}`}
                        >
                          {u.niveau}
                        </Badge>
                      </div>
                      <div className={`text-xs mt-0.5 truncate ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                        {u.name}
                      </div>
                      <div className={`flex gap-3 mt-1 text-[11px] ${isSelected ? "text-primary-foreground/60" : "text-muted-foreground/70"}`}>
                        <span><BookOpen className="inline h-3 w-3 mr-0.5" />{count} note{count !== 1 ? "s" : ""}</span>
                        <span>{CYCLE_LABELS[u.cycle]} · {u.credit} cr.</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Right: Grade entry ── */}
        {!selectedUe ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24 text-center gap-4 text-muted-foreground">
              <BookOpen className="h-14 w-14 opacity-25" />
              <div>
                <p className="font-semibold font-serif text-lg text-foreground">Sélectionnez une UE</p>
                <p className="text-sm mt-1">Choisissez une unité d'enseignement dans le panneau gauche pour commencer la saisie.</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* UE header */}
            <Card className="bg-primary text-primary-foreground">
              <CardContent className="pt-4 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-lg">{selectedUe.code}</span>
                      <Badge className="border-primary-foreground/40 text-primary-foreground bg-transparent border font-mono">
                        {selectedUe.niveau}
                      </Badge>
                    </div>
                    <p className="text-primary-foreground/80 text-sm">{selectedUe.name}</p>
                    <p className="text-primary-foreground/60 text-xs mt-0.5">
                      {CYCLE_LABELS[selectedUe.cycle]} · {TYPE_LABELS[selectedUe.courseType]} · {selectedUe.credit} crédits · Seuil {passingGrade}/20
                    </p>
                  </div>
                  <div className="flex gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold">{eligibleStudents.length}</p>
                      <p className="text-xs text-primary-foreground/60">Éligibles</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{composantsCount}</p>
                      <p className="text-xs text-primary-foreground/60">Composants</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{gradedCount}</p>
                      <p className="text-xs text-primary-foreground/60">Notés</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground px-1">
              <span className="flex items-center gap-1.5">
                <Checkbox checked={false} className="h-3.5 w-3.5" />
                Non-composant (cocher pour désigner)
              </span>
              <span className="flex items-center gap-1.5">
                <Checkbox checked className="h-3.5 w-3.5" />
                Composant désigné
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Note enregistrée
              </span>
            </div>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                {eligibleStudents.length === 0 ? (
                  <div className="text-center py-14 text-muted-foreground">
                    <p className="font-medium">Aucun étudiant éligible pour cette UE.</p>
                    <p className="text-sm mt-1">Les étudiants doivent être en {CYCLE_LABELS[selectedUe.cycle]} — {TYPE_LABELS[selectedUe.courseType]}.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/60">
                        <TableRow>
                          <TableHead className="w-10 text-center">
                            <span className="sr-only">Composant</span>
                          </TableHead>
                          <TableHead className="w-[110px]">Matricule</TableHead>
                          <TableHead>Étudiant</TableHead>
                          <TableHead className="w-24">Parcours</TableHead>
                          <TableHead className="text-center w-14">Niv.</TableHead>
                          <TableHead className="text-center w-20">UE</TableHead>
                          <TableHead className="text-center w-28">
                            Devoir
                            <span className="block text-[10px] font-normal text-muted-foreground">40% · /20</span>
                          </TableHead>
                          <TableHead className="text-center w-28">
                            Examen
                            <span className="block text-[10px] font-normal text-muted-foreground">60% · /20</span>
                          </TableHead>
                          <TableHead className="text-center w-28">
                            Note finale
                            <span className="block text-[10px] font-normal text-muted-foreground">/20</span>
                          </TableHead>
                          <TableHead className="text-center w-24">Décision</TableHead>
                          <TableHead className="text-right w-24">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {eligibleStudents.map((student) => {
                          const row = rowStates[student.id] ?? {
                            selected: false, devoir: "", examen: "", saving: false,
                          };
                          const hasGrade = !!row.existingGradeId;
                          const finalGrade = computeFinal(row.devoir, row.examen);
                          const isValidated = finalGrade !== null && finalGrade >= passingGrade;
                          const canSave = row.selected && row.devoir !== "" && row.examen !== "" && finalGrade !== null;

                          return (
                            <TableRow
                              key={student.id}
                              data-testid={`grade-row-${student.id}`}
                              className={`transition-colors ${
                                hasGrade
                                  ? "bg-emerald-50/50 hover:bg-emerald-50"
                                  : row.selected
                                  ? "bg-amber-50/50 hover:bg-amber-50"
                                  : "hover:bg-muted/20 opacity-70"
                              }`}
                            >
                              {/* Checkbox */}
                              <TableCell className="text-center">
                                <Checkbox
                                  checked={row.selected}
                                  onCheckedChange={(checked) => {
                                    if (hasGrade) return; // can't uncheck if grade exists
                                    setRow(student.id, { selected: !!checked });
                                  }}
                                  disabled={hasGrade}
                                  data-testid={`checkbox-composant-${student.id}`}
                                  aria-label="Désigner comme composant"
                                />
                              </TableCell>

                              {/* Matricule */}
                              <TableCell className="font-mono text-sm text-muted-foreground">{student.matricule}</TableCell>

                              {/* Nom */}
                              <TableCell>
                                <div className="font-semibold text-sm text-foreground">
                                  {student.lastName.toUpperCase()} {student.firstName}
                                </div>
                              </TableCell>

                              {/* Parcours */}
                              <TableCell>
                                <Badge variant="secondary" className="text-xs font-normal">
                                  {student.parcours}
                                </Badge>
                              </TableCell>

                              {/* Niveau */}
                              <TableCell className="text-center">
                                <Badge className="font-mono text-xs">{student.niveau}</Badge>
                              </TableCell>

                              {/* UE code */}
                              <TableCell className="text-center">
                                <span className="font-mono text-xs font-bold text-primary">{selectedUe.code}</span>
                              </TableCell>

                              {/* Devoir */}
                              <TableCell className="text-center">
                                {row.selected ? (
                                  <Input
                                    type="number"
                                    step="0.25"
                                    min="0"
                                    max="20"
                                    value={row.devoir}
                                    onChange={(e) => setRow(student.id, { devoir: e.target.value })}
                                    disabled={row.saving}
                                    placeholder="0–20"
                                    className="w-20 text-center h-8 text-sm mx-auto"
                                    data-testid={`input-devoir-${student.id}`}
                                  />
                                ) : (
                                  <span className="text-muted-foreground/40 text-sm">—</span>
                                )}
                              </TableCell>

                              {/* Examen */}
                              <TableCell className="text-center">
                                {row.selected ? (
                                  <Input
                                    type="number"
                                    step="0.25"
                                    min="0"
                                    max="20"
                                    value={row.examen}
                                    onChange={(e) => setRow(student.id, { examen: e.target.value })}
                                    disabled={row.saving}
                                    placeholder="0–20"
                                    className="w-20 text-center h-8 text-sm mx-auto"
                                    data-testid={`input-examen-${student.id}`}
                                  />
                                ) : (
                                  <span className="text-muted-foreground/40 text-sm">—</span>
                                )}
                              </TableCell>

                              {/* Note finale */}
                              <TableCell className="text-center">
                                {finalGrade !== null ? (
                                  <span className={`font-bold font-mono text-sm ${
                                    isValidated ? "text-emerald-700" : "text-red-700"
                                  }`}>
                                    {finalGrade.toFixed(2)}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground/40 text-sm">—</span>
                                )}
                              </TableCell>

                              {/* Décision */}
                              <TableCell className="text-center">
                                {finalGrade !== null ? (
                                  <Badge
                                    variant="outline"
                                    className={isValidated
                                      ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 text-xs"
                                      : "bg-red-100 text-red-800 border-red-200 hover:bg-red-100 text-xs"}
                                  >
                                    {isValidated
                                      ? <><CheckCircle2 className="inline h-3 w-3 mr-1" />Validé</>
                                      : <><XCircle className="inline h-3 w-3 mr-1" />Ajourné</>}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground/40 text-xs">—</span>
                                )}
                              </TableCell>

                              {/* Actions */}
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  {row.selected && (
                                    <Button
                                      size="sm"
                                      variant={hasGrade ? "outline" : "default"}
                                      className="h-7 px-2 text-xs"
                                      onClick={() => handleSaveRow(student.id)}
                                      disabled={!canSave || row.saving}
                                      data-testid={`button-save-${student.id}`}
                                    >
                                      {row.saving
                                        ? <Loader2 className="h-3 w-3 animate-spin" />
                                        : <><Save className="h-3 w-3 mr-1" />{hasGrade ? "Maj" : "Sauv."}</>}
                                    </Button>
                                  )}
                                  {hasGrade && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                      onClick={() => handleDeleteRow(student.id)}
                                      disabled={row.saving}
                                      data-testid={`button-delete-${student.id}`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Summary row */}
            {gradedCount > 0 && (
              <Card className="bg-muted/40">
                <CardContent className="pt-3 pb-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Composants</p>
                      <p className="font-bold text-xl">{composantsCount}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Notés</p>
                      <p className="font-bold text-xl">{gradedCount}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Validés</p>
                      <p className="font-bold text-xl text-emerald-700">
                        {eligibleStudents.filter((s) => {
                          const row = rowStates[s.id];
                          const f = computeFinal(row?.devoir ?? "", row?.examen ?? "");
                          return f !== null && f >= passingGrade;
                        }).length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Moyenne UE</p>
                      <p className="font-bold text-xl">
                        {(() => {
                          const vals = eligibleStudents
                            .map((s) => computeFinal(rowStates[s.id]?.devoir ?? "", rowStates[s.id]?.examen ?? ""))
                            .filter((v): v is number => v !== null);
                          return vals.length > 0
                            ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)
                            : "—";
                        })()}/20
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
