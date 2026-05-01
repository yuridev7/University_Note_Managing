import { useState, useEffect } from "react";
import {
  useListUes, useCreateUe, useUpdateUe, useDeleteUe, useGetUe,
  getListUesQueryKey, getGetStatsSummaryQueryKey, getGetUeQueryKey, getGetUeStatsQueryKey,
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
import { Plus, Edit2, Trash2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CYCLE_LABELS, TYPE_LABELS, NIVEAU_LABELS, getNiveauxForCycle } from "@/lib/constants";

const ueSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  code: z.string().min(1, "Le code est requis"),
  cycle: z.enum(["licence", "master"]),
  courseType: z.enum(["jour", "soir"]),
  niveau: z.enum(["L1", "L2", "L3", "M1", "M2"]),
  credit: z.coerce.number().min(1, "Le crédit doit être supérieur à 0"),
});

type UeFormValues = z.infer<typeof ueSchema>;

function UeForm({
  form,
  onSubmit,
  isPending,
  submitLabel,
}: {
  form: ReturnType<typeof useForm<UeFormValues>>;
  onSubmit: (data: UeFormValues) => void;
  isPending: boolean;
  submitLabel: string;
}) {
  const selectedCycle = useWatch({ control: form.control, name: "cycle" });
  const niveaux = getNiveauxForCycle(selectedCycle);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="code" render={({ field }) => (
            <FormItem><FormLabel>Code UE</FormLabel><FormControl><Input placeholder="ex: INFO101" {...field} data-testid="input-ue-code" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="credit" render={({ field }) => (
            <FormItem>
              <FormLabel>Crédits</FormLabel>
              <FormControl><Input type="number" min="1" max="10" {...field} data-testid="input-ue-credit" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Intitulé de l'UE</FormLabel><FormControl><Input placeholder="ex: Algorithmique et Structures de Données" {...field} data-testid="input-ue-name" /></FormControl><FormMessage /></FormItem>
        )} />

        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="cycle" render={({ field }) => (
            <FormItem>
              <FormLabel>Cycle</FormLabel>
              <Select onValueChange={(v) => { field.onChange(v); form.setValue("niveau", "" as never); }} value={field.value}>
                <FormControl><SelectTrigger data-testid="select-ue-cycle"><SelectValue placeholder="Cycle" /></SelectTrigger></FormControl>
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
                <FormControl><SelectTrigger data-testid="select-ue-type"><SelectValue placeholder="Type" /></SelectTrigger></FormControl>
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
              <FormControl><SelectTrigger data-testid="select-ue-niveau"><SelectValue placeholder="Sélectionner l'année" /></SelectTrigger></FormControl>
              <SelectContent>
                {niveaux.map((n) => (
                  <SelectItem key={n} value={n}>{NIVEAU_LABELS[n]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />

        <DialogFooter>
          <Button type="submit" disabled={isPending} data-testid="button-ue-submit">{submitLabel}</Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export default function Ues() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: ues, isLoading } = useListUes();
  const createUe = useCreateUe();
  const updateUe = useUpdateUe();
  const deleteUe = useDeleteUe();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingUeId, setEditingUeId] = useState<number | null>(null);
  const [filterNiveau, setFilterNiveau] = useState<string>("all");

  const { data: editingUeData } = useGetUe(editingUeId ?? 0, {
    query: { enabled: !!editingUeId, queryKey: getGetUeQueryKey(editingUeId ?? 0) },
  });

  const addForm = useForm<UeFormValues>({
    resolver: zodResolver(ueSchema),
    defaultValues: { name: "", code: "", cycle: "licence", courseType: "jour", niveau: "L1", credit: 3 },
  });

  const editForm = useForm<UeFormValues>({
    resolver: zodResolver(ueSchema),
    defaultValues: { name: "", code: "", cycle: "licence", courseType: "jour", niveau: "L1", credit: 3 },
  });

  useEffect(() => {
    if (editingUeData) {
      editForm.reset({
        name: editingUeData.name,
        code: editingUeData.code,
        cycle: editingUeData.cycle as "licence" | "master",
        courseType: editingUeData.courseType as "jour" | "soir",
        niveau: editingUeData.niveau as "L1" | "L2" | "L3" | "M1" | "M2",
        credit: editingUeData.credit,
      });
    }
  }, [editingUeData, editForm]);

  const invalidateUes = () => {
    queryClient.invalidateQueries({ queryKey: getListUesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
  };

  const onAdd = (data: UeFormValues) => {
    createUe.mutate({ data }, {
      onSuccess: () => {
        invalidateUes();
        toast({ title: "Succès", description: "UE ajoutée." });
        setIsAddOpen(false);
        addForm.reset();
      },
    });
  };

  const onEdit = (data: UeFormValues) => {
    if (!editingUeId) return;
    updateUe.mutate({ id: editingUeId, data }, {
      onSuccess: () => {
        invalidateUes();
        if (editingUeId) queryClient.invalidateQueries({ queryKey: getGetUeQueryKey(editingUeId) });
        toast({ title: "Succès", description: "UE mise à jour." });
        setEditingUeId(null);
        editForm.reset();
      },
    });
  };

  const handleDelete = (id: number) => {
    deleteUe.mutate({ id }, {
      onSuccess: () => {
        invalidateUes();
        toast({ title: "Succès", description: "UE supprimée." });
      },
    });
  };

  const niveauxAvailable = ["L1", "L2", "L3", "M1", "M2"];
  const filteredUes = filterNiveau === "all"
    ? ues ?? []
    : ues?.filter((u) => u.niveau === filterNiveau) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Unités d'Enseignement</h1>
          <p className="text-muted-foreground mt-1">Gestion du catalogue des cours.</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={(open) => { if (!open) addForm.reset(); setIsAddOpen(open); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-ue">
              <Plus className="mr-2 h-4 w-4" /> Nouvelle UE
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-serif">Ajouter une UE</DialogTitle></DialogHeader>
            <UeForm form={addForm} onSubmit={onAdd} isPending={createUe.isPending} submitLabel="Enregistrer" />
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
            data-testid={`filter-niveau-${n}`}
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
          ) : filteredUes.length === 0 ? (
            <div className="text-center py-16">
              <AlertCircle className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="text-lg font-serif text-foreground mb-1">Aucune UE</h3>
              <p className="text-muted-foreground text-sm">Aucune unité d'enseignement pour ce niveau.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[110px]">Code</TableHead>
                    <TableHead>Intitulé</TableHead>
                    <TableHead>Année</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead className="text-center">Crédits</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUes.map((ue) => (
                    <TableRow key={ue.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-ue-${ue.id}`}>
                      <TableCell className="font-mono text-sm font-semibold text-primary">{ue.code}</TableCell>
                      <TableCell className="font-medium">{ue.name}</TableCell>
                      <TableCell>
                        <Badge className="font-mono">{ue.niveau}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{CYCLE_LABELS[ue.cycle]}</Badge>
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{TYPE_LABELS[ue.courseType]}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-mono font-bold text-secondary-foreground">{ue.credit} cr.</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Dialog open={editingUeId === ue.id} onOpenChange={(open) => {
                            if (!open) { setEditingUeId(null); editForm.reset(); }
                            else setEditingUeId(ue.id);
                          }}>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" data-testid={`button-edit-ue-${ue.id}`}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader><DialogTitle className="font-serif">Modifier l'UE</DialogTitle></DialogHeader>
                              <UeForm form={editForm} onSubmit={onEdit} isPending={updateUe.isPending} submitLabel="Mettre à jour" />
                            </DialogContent>
                          </Dialog>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" data-testid={`button-delete-ue-${ue.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle className="font-serif">Confirmer la suppression</AlertDialogTitle>
                                <AlertDialogDescription>Cette action est irréversible. Toutes les notes associées à <strong>{ue.code}</strong> seront supprimées.</AlertDialogDescription>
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
