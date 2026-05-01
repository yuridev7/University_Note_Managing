import { useState, useEffect } from "react";
import { 
  useListUes, 
  useCreateUe, 
  useUpdateUe, 
  useDeleteUe, 
  useGetUe,
  getListUesQueryKey, 
  getGetStatsSummaryQueryKey,
  getGetUeQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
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
import { Plus, Edit2, Trash2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

const ueSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  code: z.string().min(1, "Le code est requis"),
  cycle: z.enum(["licence", "master"]),
  courseType: z.enum(["jour", "soir"]),
  coefficient: z.coerce.number().min(1, "Le coefficient doit être supérieur à 0"),
});

type UeFormValues = z.infer<typeof ueSchema>;

export default function Ues() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: ues, isLoading } = useListUes();
  const createUe = useCreateUe();
  const updateUe = useUpdateUe();
  const deleteUe = useDeleteUe();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingUeId, setEditingUeId] = useState<number | null>(null);

  const { data: editingUeData } = useGetUe(editingUeId || 0, {
    query: {
      enabled: !!editingUeId,
      queryKey: getGetUeQueryKey(editingUeId || 0)
    }
  });

  const form = useForm<UeFormValues>({
    resolver: zodResolver(ueSchema),
    defaultValues: {
      name: "",
      code: "",
      cycle: "licence",
      courseType: "jour",
      coefficient: 1,
    },
  });

  useEffect(() => {
    if (editingUeData) {
      form.reset({
        name: editingUeData.name,
        code: editingUeData.code,
        cycle: editingUeData.cycle as any,
        courseType: editingUeData.courseType as any,
        coefficient: editingUeData.coefficient,
      });
    }
  }, [editingUeData, form]);

  const onSubmit = (data: UeFormValues) => {
    if (editingUeId) {
      updateUe.mutate(
        { id: editingUeId, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListUesQueryKey() });
            if (editingUeId) {
              queryClient.invalidateQueries({ queryKey: getGetUeQueryKey(editingUeId) });
            }
            toast({ title: "Succès", description: "UE mise à jour." });
            setEditingUeId(null);
            form.reset();
          },
        }
      );
    } else {
      createUe.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListUesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
            toast({ title: "Succès", description: "UE ajoutée." });
            setIsAddOpen(false);
            form.reset();
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    deleteUe.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
          toast({ title: "Succès", description: "UE supprimée." });
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Unités d'Enseignement</h1>
          <p className="text-muted-foreground mt-1">Gestion du catalogue des cours.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          if (!open) form.reset();
          setIsAddOpen(open);
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle UE
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Ajouter une UE</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="code" render={({ field }) => (
                  <FormItem><FormLabel>Code de l'UE</FormLabel><FormControl><Input placeholder="ex: INFO101" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Intitulé</FormLabel><FormControl><Input placeholder="ex: Algorithmique" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="coefficient" render={({ field }) => (
                  <FormItem><FormLabel>Coefficient</FormLabel><FormControl><Input type="number" min="1" {...field} /></FormControl><FormMessage /></FormItem>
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
                      <FormLabel>Type de cours</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="jour">Jour</SelectItem><SelectItem value="soir">Soir</SelectItem></SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <DialogFooter><Button type="submit" disabled={createUe.isPending}>Enregistrer</Button></DialogFooter>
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
          ) : ues?.length === 0 ? (
            <div className="text-center py-16">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-serif text-foreground mb-1">Aucune UE</h3>
              <p className="text-muted-foreground">Ajoutez une unité d'enseignement pour commencer.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px]">Code</TableHead>
                    <TableHead>Intitulé</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead className="text-center">Coefficient</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ues?.map((ue) => (
                    <TableRow key={ue.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-mono text-sm font-semibold text-primary">{ue.code}</TableCell>
                      <TableCell className="font-medium">{ue.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize font-normal">{ue.cycle}</Badge>
                          <span className="text-xs text-muted-foreground capitalize bg-muted px-2 py-1 rounded-sm">{ue.courseType}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-mono font-bold text-secondary-foreground">{ue.coefficient}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Dialog open={editingUeId === ue.id} onOpenChange={(open) => {
                            if (!open) { setEditingUeId(null); form.reset(); }
                            else { setEditingUeId(ue.id); }
                          }}>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="hover:bg-muted"><Edit2 className="h-4 w-4 text-foreground" /></Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader><DialogTitle className="font-serif">Modifier l'UE</DialogTitle></DialogHeader>
                              <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                  <FormField control={form.control} name="code" render={({ field }) => (
                                    <FormItem><FormLabel>Code de l'UE</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="name" render={({ field }) => (
                                    <FormItem><FormLabel>Intitulé</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="coefficient" render={({ field }) => (
                                    <FormItem><FormLabel>Coefficient</FormLabel><FormControl><Input type="number" min="1" {...field} /></FormControl><FormMessage /></FormItem>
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
                                        <FormLabel>Type de cours</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                          <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger></FormControl>
                                          <SelectContent><SelectItem value="jour">Jour</SelectItem><SelectItem value="soir">Soir</SelectItem></SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )} />
                                  </div>
                                  <DialogFooter><Button type="submit" disabled={updateUe.isPending}>Mettre à jour</Button></DialogFooter>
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
                                <AlertDialogDescription>Cette action est irréversible. Toutes les notes associées à cette UE seront également supprimées.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(ue.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
