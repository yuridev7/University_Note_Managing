import { useState } from "react";
import {
  useListGrades, useCreateGrade, useDeleteGrade,
  useListStudents, useListUes,
  getListGradesQueryKey, getGetStudentStatsQueryKey,
  getGetUeStatsQueryKey, getGetStatsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { CYCLE_LABELS, TYPE_LABELS, NIVEAU_LABELS, getNiveauxForCycle } from "@/lib/constants";

const gradeSchema = z.object({
  studentId: z.coerce.number().min(1, "L'étudiant est requis"),
  ueId: z.coerce.number().min(1, "L'UE est requise"),
  devoir: z.coerce.number().min(0, "La note doit être positive").max(20, "Maximum 20"),
  examen: z.coerce.number().min(0, "La note doit être positive").max(20, "Maximum 20"),
});

type GradeFormValues = z.infer<typeof gradeSchema>;

export default function Grades() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterCycle, setFilterCycle] = useState<string>("all");
  const [filterNiveau, setFilterNiveau] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");

  const { data: grades, isLoading: loadingGrades } = useListGrades();
  const { data: students, isLoading: loadingStudents } = useListStudents();
  const { data: ues, isLoading: loadingUes } = useListUes();

  const createGrade = useCreateGrade();
  const deleteGrade = useDeleteGrade();

  const form = useForm<GradeFormValues>({
    resolver: zodResolver(gradeSchema),
    defaultValues: { devoir: 0, examen: 0 },
  });

  const selectedStudentId = form.watch("studentId");
  const selectedStudent = students?.find((s) => s.id === selectedStudentId);

  const niveauxForCycle = filterCycle !== "all" ? getNiveauxForCycle(filterCycle) : ["L1", "L2", "L3", "M1", "M2"];

  const filteredStudents = students?.filter((s) => {
    if (filterCycle !== "all" && s.cycle !== filterCycle) return false;
    if (filterNiveau !== "all" && s.niveau !== filterNiveau) return false;
    if (filterType !== "all" && s.courseType !== filterType) return false;
    return true;
  }) ?? [];

  // When a student is selected, only show UEs matching their cycle & type
  const filteredUes = ues?.filter((u) => {
    if (!selectedStudent) return true;
    return u.cycle === selectedStudent.cycle && u.courseType === selectedStudent.courseType;
  }) ?? [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
  };

  const onSubmit = (data: GradeFormValues) => {
    createGrade.mutate(
      { data: { studentId: data.studentId, ueId: data.ueId, devoir: data.devoir, examen: data.examen } },
      {
        onSuccess: () => {
          invalidateAll();
          toast({ title: "Succès", description: "Note enregistrée avec succès." });
          form.reset({ studentId: data.studentId, ueId: data.ueId, devoir: 0, examen: 0 });
        },
        onError: () => {
          toast({ title: "Erreur", description: "Impossible d'enregistrer.", variant: "destructive" });
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteGrade.mutate({ id }, {
      onSuccess: () => {
        invalidateAll();
        toast({ title: "Succès", description: "Note supprimée." });
      },
    });
  };

  const getStudentName = (id: number) => {
    const s = students?.find((st) => st.id === id);
    return s ? `${s.lastName} ${s.firstName}` : "Inconnu";
  };
  const getStudentInfo = (id: number) => {
    const s = students?.find((st) => st.id === id);
    return s ? `${s.niveau} · ${s.matricule}` : "";
  };
  const getUeName = (id: number) => {
    const u = ues?.find((ue) => ue.id === id);
    return u ? `${u.code} – ${u.name}` : "Inconnue";
  };
  const computedFinal = (devoir: number, examen: number) =>
    (devoir * 0.4 + examen * 0.6).toFixed(2);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Saisie des Notes</h1>
        <p className="text-muted-foreground mt-1">Devoir (40%) + Examen (60%) = Note finale.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[380px_1fr]">
        {/* Form */}
        <Card className="h-fit sticky top-6">
          <CardHeader>
            <CardTitle className="font-serif">Nouvelle Évaluation</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Student filter */}
            <div className="mb-4 space-y-3 pb-4 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Filtrer les étudiants
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Cycle</label>
                  <Select value={filterCycle} onValueChange={(v) => {
                    setFilterCycle(v);
                    setFilterNiveau("all");
                    form.setValue("studentId", 0 as never);
                  }}>
                    <SelectTrigger data-testid="filter-cycle"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="licence">Licence</SelectItem>
                      <SelectItem value="master">Master</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                  <Select value={filterType} onValueChange={(v) => { setFilterType(v); form.setValue("studentId", 0 as never); }}>
                    <SelectTrigger data-testid="filter-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="jour">Jour</SelectItem>
                      <SelectItem value="soir">Soir</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Niveau / Année</label>
                <Select value={filterNiveau} onValueChange={(v) => { setFilterNiveau(v); form.setValue("studentId", 0 as never); }}>
                  <SelectTrigger data-testid="filter-niveau"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les niveaux</SelectItem>
                    {niveauxForCycle.map((n) => (
                      <SelectItem key={n} value={n}>{NIVEAU_LABELS[n]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {/* Student */}
                <FormField control={form.control} name="studentId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Étudiant</FormLabel>
                    {loadingStudents ? <Skeleton className="h-9 w-full" /> : (
                      <Select
                        onValueChange={(v) => { field.onChange(Number(v)); form.setValue("ueId", 0 as never); }}
                        value={field.value ? field.value.toString() : ""}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-student">
                            <SelectValue placeholder="Sélectionner un étudiant" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredStudents.length === 0 ? (
                            <div className="px-3 py-2 text-sm text-muted-foreground">Aucun étudiant trouvé</div>
                          ) : filteredStudents.map((s) => (
                            <SelectItem key={s.id} value={s.id.toString()}>
                              <div>
                                <span className="font-medium">{s.lastName} {s.firstName}</span>
                                <span className="ml-2 text-xs text-muted-foreground">{s.niveau} · {s.matricule}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />

                {/* UE — filtered by student's cycle & type */}
                <FormField control={form.control} name="ueId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité d'Enseignement</FormLabel>
                    {loadingUes ? <Skeleton className="h-9 w-full" /> : (
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? field.value.toString() : ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-ue">
                            <SelectValue placeholder="Sélectionner une UE" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredUes.length === 0 ? (
                            <div className="px-3 py-2 text-sm text-muted-foreground">
                              {selectedStudent ? "Aucune UE pour ce parcours" : "Sélectionnez un étudiant d'abord"}
                            </div>
                          ) : filteredUes.map((u) => (
                            <SelectItem key={u.id} value={u.id.toString()}>
                              {u.niveau} · {u.code} – {u.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Devoir (40%) */}
                <FormField control={form.control} name="devoir" render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Devoir <span className="text-xs font-normal text-muted-foreground">(40% de la note finale, sur 20)</span>
                    </FormLabel>
                    <FormControl>
                      <Input data-testid="input-devoir" type="number" step="0.25" min="0" max="20" placeholder="ex: 14.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Examen (60%) */}
                <FormField control={form.control} name="examen" render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Examen <span className="text-xs font-normal text-muted-foreground">(60% de la note finale, sur 20)</span>
                    </FormLabel>
                    <FormControl>
                      <Input data-testid="input-examen" type="number" step="0.25" min="0" max="20" placeholder="ex: 12.00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Live preview of final grade */}
                {form.watch("devoir") !== undefined && form.watch("examen") !== undefined && (
                  <div className="rounded-md bg-muted px-3 py-2 text-sm flex justify-between items-center">
                    <span className="text-muted-foreground">Note finale calculée</span>
                    <span className="font-bold font-mono text-primary">
                      {computedFinal(Number(form.watch("devoir")), Number(form.watch("examen")))} / 20
                    </span>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={createGrade.isPending} data-testid="button-submit-grade">
                  <Plus className="mr-2 h-4 w-4" /> Enregistrer
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Historique des Évaluations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingGrades || loadingStudents || loadingUes ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : grades?.length === 0 ? (
              <div className="text-center py-14 text-muted-foreground">Aucune note enregistrée.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Étudiant</TableHead>
                    <TableHead>Niveau</TableHead>
                    <TableHead>UE</TableHead>
                    <TableHead className="text-right">Devoir <span className="text-muted-foreground font-normal text-xs">40%</span></TableHead>
                    <TableHead className="text-right">Examen <span className="text-muted-foreground font-normal text-xs">60%</span></TableHead>
                    <TableHead className="text-right">Note finale</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grades?.slice().reverse().map((grade) => {
                    const student = students?.find((s) => s.id === grade.studentId);
                    return (
                      <TableRow key={grade.id} data-testid={`row-grade-${grade.id}`}>
                        <TableCell className="font-medium">{getStudentName(grade.studentId)}</TableCell>
                        <TableCell>
                          {student && <Badge className="font-mono">{student.niveau}</Badge>}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{getUeName(grade.ueId)}</TableCell>
                        <TableCell className="text-right font-mono">{grade.devoir.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono">{grade.examen.toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="font-mono font-bold text-sm border-primary text-primary">
                            {grade.value.toFixed(2)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost" size="icon"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => handleDelete(grade.id)}
                            disabled={deleteGrade.isPending}
                            data-testid={`button-delete-grade-${grade.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
