import { useState } from "react";
import { useListGrades, useCreateGrade, useDeleteGrade, useListStudents, useListUes, getListGradesQueryKey, getGetStudentStatsQueryKey, getGetUeStatsQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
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
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const gradeSchema = z.object({
  studentId: z.coerce.number().min(1, "L'étudiant est requis"),
  ueId: z.coerce.number().min(1, "L'UE est requise"),
  value: z.coerce.number().min(0, "La note doit être positive").max(20, "La note maximum est 20"),
});

type GradeFormValues = z.infer<typeof gradeSchema>;

export default function Grades() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: grades, isLoading: loadingGrades } = useListGrades();
  const { data: students, isLoading: loadingStudents } = useListStudents();
  const { data: ues, isLoading: loadingUes } = useListUes();
  
  const createGrade = useCreateGrade();
  const deleteGrade = useDeleteGrade();

  const form = useForm<GradeFormValues>({
    resolver: zodResolver(gradeSchema),
    defaultValues: {
      value: 0,
    },
  });

  const onSubmit = (data: GradeFormValues) => {
    createGrade.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
          toast({ title: "Succès", description: "Note enregistrée." });
          form.reset({ ...form.getValues(), value: 0 }); // Keep selected student/UE
        },
        onError: () => {
          toast({ title: "Erreur", description: "Impossible d'enregistrer la note.", variant: "destructive" });
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteGrade.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
          toast({ title: "Succès", description: "Note supprimée." });
        },
      }
    );
  };

  const getStudentName = (id: number) => {
    const student = students?.find(s => s.id === id);
    return student ? `${student.firstName} ${student.lastName} (${student.matricule})` : 'Inconnu';
  };

  const getUeName = (id: number) => {
    const ue = ues?.find(u => u.id === id);
    return ue ? `${ue.code} - ${ue.name}` : 'Inconnue';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-foreground">Saisie des Notes</h1>
        <p className="text-muted-foreground">Enregistrement et suivi des évaluations.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[350px_1fr]">
        <Card className="h-fit sticky top-6">
          <CardHeader>
            <CardTitle className="font-serif">Nouvelle Évaluation</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="studentId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Étudiant</FormLabel>
                    <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value?.toString()}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner un étudiant" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {students?.map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>{s.lastName} {s.firstName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="ueId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité d'Enseignement</FormLabel>
                    <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value?.toString()}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner une UE" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {ues?.map(u => (
                          <SelectItem key={u.id} value={u.id.toString()}>{u.code} - {u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="value" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Note (sur 20)</FormLabel>
                    <FormControl><Input type="number" step="0.25" min="0" max="20" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" className="w-full" disabled={createGrade.isPending}>
                  <Plus className="mr-2 h-4 w-4" /> Enregistrer la note
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Historique des Saisies</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingGrades || loadingStudents || loadingUes ? (
              <div className="p-6 space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
            ) : grades?.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">Aucune note enregistrée.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Étudiant</TableHead>
                    <TableHead>Unité d'Enseignement</TableHead>
                    <TableHead className="text-right">Note</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grades?.slice().reverse().map((grade) => (
                    <TableRow key={grade.id}>
                      <TableCell className="font-medium">{getStudentName(grade.studentId)}</TableCell>
                      <TableCell>{getUeName(grade.ueId)}</TableCell>
                      <TableCell className="text-right font-mono font-bold text-lg">
                        {grade.value.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(grade.id)}
                          disabled={deleteGrade.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
