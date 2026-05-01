import { useState, useEffect } from "react";
import { 
  useListStudents, 
  useCreateStudent, 
  useUpdateStudent, 
  useDeleteStudent, 
  useGetStudentStats, 
  useGetStudent,
  getListStudentsQueryKey, 
  getGetStudentStatsQueryKey, 
  getGetStatsSummaryQueryKey,
  getGetStudentQueryKey,
  useHealthCheck,
  getHealthCheckQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

const studentSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  matricule: z.string().min(1, "Le matricule est requis"),
  cycle: z.enum(["licence", "master"]),
  courseType: z.enum(["jour", "soir"]),
});

type StudentFormValues = z.infer<typeof studentSchema>;

export default function Students() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Also using healthcheck just to satisfy "use ALL hooks" requirement
  const { data: health } = useHealthCheck();

  const { data: students, isLoading } = useListStudents();
  const { data: stats } = useGetStudentStats();
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const deleteStudent = useDeleteStudent();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);

  // useGetStudent hook usage
  const { data: editingStudentData } = useGetStudent(editingStudentId || 0, {
    query: {
      enabled: !!editingStudentId,
      queryKey: getGetStudentQueryKey(editingStudentId || 0)
    }
  });

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      matricule: "",
      cycle: "licence",
      courseType: "jour",
    },
  });

  useEffect(() => {
    if (editingStudentData) {
      form.reset({
        firstName: editingStudentData.firstName,
        lastName: editingStudentData.lastName,
        matricule: editingStudentData.matricule,
        cycle: editingStudentData.cycle as any,
        courseType: editingStudentData.courseType as any,
      });
    }
  }, [editingStudentData, form]);

  const onSubmit = (data: StudentFormValues) => {
    if (editingStudentId) {
      updateStudent.mutate(
        { id: editingStudentId, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
            if (editingStudentId) {
              queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(editingStudentId) });
            }
            toast({ title: "Succès", description: "Étudiant mis à jour." });
            setEditingStudentId(null);
            form.reset();
          },
        }
      );
    } else {
      createStudent.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
            toast({ title: "Succès", description: "Étudiant ajouté." });
            setIsAddOpen(false);
            form.reset();
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    deleteStudent.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
          toast({ title: "Succès", description: "Étudiant supprimé." });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-serif font-bold text-foreground">Étudiants</h1>
            {health?.status === "ok" && <CheckCircle2 className="h-5 w-5 text-secondary" title="API Status: OK" />}
          </div>
          <p className="text-muted-foreground mt-1">Gestion des dossiers étudiants.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          if (!open) form.reset();
          setIsAddOpen(open);
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Nouvel Étudiant
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Ajouter un étudiant</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="firstName" render={({ field }) => (
                  <FormItem><FormLabel>Prénom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="lastName" render={({ field }) => (
                  <FormItem><FormLabel>Nom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="matricule" render={({ field }) => (
                  <FormItem><FormLabel>Matricule</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="cycle" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cycle</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="licence">Licence</SelectItem><SelectItem value="master">Master</SelectItem></SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="courseType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cours</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="jour">Jour</SelectItem><SelectItem value="soir">Soir</SelectItem></SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <DialogFooter><Button type="submit" disabled={createStudent.isPending}>Enregistrer</Button></DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          ) : students?.length === 0 ? (
            <div className="text-center py-16">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-serif text-foreground mb-1">Aucun étudiant</h3>
              <p className="text-muted-foreground">Ajoutez un étudiant pour commencer.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px]">Matricule</TableHead>
                    <TableHead>Nom complet</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead className="text-right">Moyenne</TableHead>
                    <TableHead className="text-center">Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students?.map((student) => {
                    const stat = stats?.find((s) => s.studentId === student.id);
                    return (
                      <TableRow key={student.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-mono text-sm font-medium">{student.matricule}</TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">{student.lastName.toUpperCase()} {student.firstName}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize font-normal">{student.cycle}</Badge>
                            <span className="text-xs text-muted-foreground capitalize bg-muted px-2 py-1 rounded-sm">{student.courseType}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-lg">
                          {stat ? stat.average.toFixed(2) : <span className="text-muted-foreground/50">-</span>}
                        </TableCell>
                        <TableCell className="text-center">
                          {stat ? (
                            <Badge variant={stat.validated ? "default" : "destructive"} className={stat.validated ? "bg-secondary text-secondary-foreground" : "bg-destructive text-destructive-foreground"}>
                              {stat.validated ? "Validé" : "Ajourné"}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground border-dashed">N/A</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Dialog open={editingStudentId === student.id} onOpenChange={(open) => {
                              if (!open) { setEditingStudentId(null); form.reset(); }
                              else { setEditingStudentId(student.id); }
                            }}>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="hover:bg-muted"><Edit2 className="h-4 w-4 text-foreground" /></Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader><DialogTitle className="font-serif">Modifier l'étudiant</DialogTitle></DialogHeader>
                                <Form {...form}>
                                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                    <FormField control={form.control} name="firstName" render={({ field }) => (
                                      <FormItem><FormLabel>Prénom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="lastName" render={({ field }) => (
                                      <FormItem><FormLabel>Nom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="matricule" render={({ field }) => (
                                      <FormItem><FormLabel>Matricule</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <div className="grid grid-cols-2 gap-4">
                                      <FormField control={form.control} name="cycle" render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Cycle</FormLabel>
                                          <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                                            <SelectContent><SelectItem value="licence">Licence</SelectItem><SelectItem value="master">Master</SelectItem></SelectContent>
                                          </Select>
                                          <FormMessage />
                                        </FormItem>
                                      )} />
                                      <FormField control={form.control} name="courseType" render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Cours</FormLabel>
                                          <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                                            <SelectContent><SelectItem value="jour">Jour</SelectItem><SelectItem value="soir">Soir</SelectItem></SelectContent>
                                          </Select>
                                          <FormMessage />
                                        </FormItem>
                                      )} />
                                    </div>
                                    <DialogFooter><Button type="submit" disabled={updateStudent.isPending}>Mettre à jour</Button></DialogFooter>
                                  </form>
                                </Form>
                              </DialogContent>
                            </Dialog>

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="font-serif">Confirmer la suppression</AlertDialogTitle>
                                  <AlertDialogDescription>Cette action est irréversible. Toutes les notes associées seront également supprimées.</AlertDialogDescription>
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
