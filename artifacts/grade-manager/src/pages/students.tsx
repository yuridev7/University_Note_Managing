import { useState, useEffect } from "react";
import {
  useListStudents, useCreateStudent, useUpdateStudent, useDeleteStudent,
  useGetStudentStats, useGetStudent,
  getListStudentsQueryKey, getGetStudentStatsQueryKey, getGetStatsSummaryQueryKey,
  getGetStudentQueryKey, useHealthCheck, getHealthCheckQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CYCLE_LABELS, TYPE_LABELS, NIVEAU_LABELS, getNiveauxForCycle } from "@/lib/constants";

const studentSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  matricule: z.string().min(1, "Le matricule est requis"),
  cycle: z.enum(["licence", "master"]),
  courseType: z.enum(["jour", "soir"]),
  niveau: z.enum(["L1", "L2", "L3", "M1", "M2"]),
});

type StudentFormValues = z.infer<typeof studentSchema>;

function StudentFormFields({ form }: { form: ReturnType<typeof useForm<StudentFormValues>> }) {
  const selectedCycle = useWatch({ control: form.control, name: "cycle" });
  const niveaux = getNiveauxForCycle(selectedCycle);

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <FormField control={form.control} name="lastName" render={({ field }) => (
          <FormItem><FormLabel>Nom</FormLabel><FormControl><Input placeholder="ex: Diallo" {...field} data-testid="input-student-lastname" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="firstName" render={({ field }) => (
          <FormItem><FormLabel>Prénom</FormLabel><FormControl><Input placeholder="ex: Aminata" {...field} data-testid="input-student-firstname" /></FormControl><FormMessage /></FormItem>
        )} />
      </div>
      <FormField control={form.control} name="matricule" render={({ field }) => (
        <FormItem><FormLabel>Matricule</FormLabel><FormControl><Input placeholder="ex: L1J2024001" {...field} data-testid="input-student-matricule" /></FormControl><FormMessage /></FormItem>
      )} />
      <div className="grid grid-cols-2 gap-4">
        <FormField control={form.control} name="cycle" render={({ field }) => (
          <FormItem>
            <FormLabel>Cycle</FormLabel>
            <Select onValueChange={(v) => { field.onChange(v); form.setValue("niveau", "" as never); }} value={field.value}>
              <FormControl><SelectTrigger data-testid="select-student-cycle"><SelectValue placeholder="Cycle" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="licence">Licence</SelectItem>
                <SelectItem value="master">Master</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="courseType" render={({ field }) => (
          <FormItem>
            <FormLabel>Type de cours</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl><SelectTrigger data-testid="select-student-type"><SelectValue placeholder="Type" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="jour">Cours du Jour</SelectItem>
                <SelectItem value="soir">Cours du Soir</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
      </div>
      <FormField control={form.control} name="niveau" render={({ field }) => (
        <FormItem>
          <FormLabel>Année / Niveau</FormLabel>
          <Select onValueChange={field.onChange} value={field.value}>
            <FormControl><SelectTrigger data-testid="select-student-niveau"><SelectValue placeholder="Sélectionner l'année" /></SelectTrigger></FormControl>
            <SelectContent>
              {niveaux.map((n) => (
                <SelectItem key={n} value={n}>{NIVEAU_LABELS[n]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );
}

export default function Students() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: health } = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey() } });
  const { data: students, isLoading } = useListStudents();
  const { data: stats } = useGetStudentStats();
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const deleteStudent = useDeleteStudent();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [filterNiveau, setFilterNiveau] = useState<string>("all");

  const { data: editingStudentData } = useGetStudent(editingStudentId ?? 0, {
    query: { enabled: !!editingStudentId, queryKey: getGetStudentQueryKey(editingStudentId ?? 0) },
  });

  const addForm = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { firstName: "", lastName: "", matricule: "", cycle: "licence", courseType: "jour", niveau: "L1" },
  });

  const editForm = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { firstName: "", lastName: "", matricule: "", cycle: "licence", courseType: "jour", niveau: "L1" },
  });

  useEffect(() => {
    if (editingStudentData) {
      editForm.reset({
        firstName: editingStudentData.firstName,
        lastName: editingStudentData.lastName,
        matricule: editingStudentData.matricule,
        cycle: editingStudentData.cycle as "licence" | "master",
        courseType: editingStudentData.courseType as "jour" | "soir",
        niveau: editingStudentData.niveau as "L1" | "L2" | "L3" | "M1" | "M2",
      });
    }
  }, [editingStudentData, editForm]);

  const invalidateStudents = () => {
    queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
  };

  const onAdd = (data: StudentFormValues) => {
    createStudent.mutate({ data }, {
      onSuccess: () => {
        invalidateStudents();
        toast({ title: "Succès", description: "Étudiant ajouté." });
        setIsAddOpen(false);
        addForm.reset();
      },
    });
  };

  const onEdit = (data: StudentFormValues) => {
    if (!editingStudentId) return;
    updateStudent.mutate({ id: editingStudentId, data }, {
      onSuccess: () => {
        invalidateStudents();
        if (editingStudentId) queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(editingStudentId) });
        toast({ title: "Succès", description: "Étudiant mis à jour." });
        setEditingStudentId(null);
        editForm.reset();
      },
    });
  };

  const handleDelete = (id: number) => {
    deleteStudent.mutate({ id }, {
      onSuccess: () => {
        invalidateStudents();
        toast({ title: "Succès", description: "Étudiant supprimé." });
      },
    });
  };

  const niveauxAvailable = ["L1", "L2", "L3", "M1", "M2"];
  const filteredStudents = filterNiveau === "all"
    ? students ?? []
    : students?.filter((s) => s.niveau === filterNiveau) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-serif font-bold text-foreground">Étudiants</h1>
            {health?.status === "ok" && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
          </div>
          <p className="text-muted-foreground mt-1">Gestion des dossiers étudiants.</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={(open) => { if (!open) addForm.reset(); setIsAddOpen(open); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-student">
              <Plus className="mr-2 h-4 w-4" /> Nouvel Étudiant
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-serif">Ajouter un étudiant</DialogTitle></DialogHeader>
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(onAdd)} className="space-y-4">
                <StudentFormFields form={addForm} />
                <DialogFooter>
                  <Button type="submit" disabled={createStudent.isPending} data-testid="button-student-submit">Enregistrer</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter by niveau */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-muted-foreground font-medium">Filtrer par niveau :</span>
        {["all", ...niveauxAvailable].map((n) => (
          <Button
            key={n}
            variant={filterNiveau === n ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterNiveau(n)}
            data-testid={`filter-student-niveau-${n}`}
          >
            {n === "all" ? "Tous" : NIVEAU_LABELS[n]}
          </Button>
        ))}
      </div>

      <Card className="border-border shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-16">
              <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="text-lg font-serif text-foreground mb-1">Aucun étudiant</h3>
              <p className="text-muted-foreground text-sm">Aucun étudiant pour ce niveau.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Matricule</TableHead>
                    <TableHead>Nom complet</TableHead>
                    <TableHead>Niveau</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead className="text-right">Moyenne</TableHead>
                    <TableHead className="text-center">Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => {
                    const stat = stats?.find((s) => s.studentId === student.id);
                    return (
                      <TableRow key={student.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-student-${student.id}`}>
                        <TableCell className="font-mono text-sm font-medium text-muted-foreground">{student.matricule}</TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground">{student.lastName.toUpperCase()} {student.firstName}</div>
                        </TableCell>
                        <TableCell>
                          <Badge className="font-mono">{student.niveau}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{CYCLE_LABELS[student.cycle]}</Badge>
                            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{TYPE_LABELS[student.courseType]}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold">
                          {stat && stat.gradeCount > 0
                            ? stat.average.toFixed(2)
                            : <span className="text-muted-foreground/50 font-normal">—</span>}
                        </TableCell>
                        <TableCell className="text-center">
                          {stat && stat.gradeCount > 0 ? (
                            <Badge
                              className={stat.validated
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                : "bg-red-100 text-red-800 border-red-200 hover:bg-red-100"}
                              variant="outline"
                            >
                              {stat.validated ? "Validé" : "Ajourné"}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground border-dashed">N/A</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Dialog open={editingStudentId === student.id} onOpenChange={(open) => {
                              if (!open) { setEditingStudentId(null); editForm.reset(); }
                              else setEditingStudentId(student.id);
                            }}>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" data-testid={`button-edit-student-${student.id}`}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader><DialogTitle className="font-serif">Modifier l'étudiant</DialogTitle></DialogHeader>
                                <Form {...editForm}>
                                  <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4">
                                    <StudentFormFields form={editForm} />
                                    <DialogFooter>
                                      <Button type="submit" disabled={updateStudent.isPending}>Mettre à jour</Button>
                                    </DialogFooter>
                                  </form>
                                </Form>
                              </DialogContent>
                            </Dialog>

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" data-testid={`button-delete-student-${student.id}`}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="font-serif">Confirmer la suppression</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Cette action est irréversible. Toutes les notes de <strong>{student.lastName} {student.firstName}</strong> seront supprimées.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(student.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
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
    </div>
  );
}
