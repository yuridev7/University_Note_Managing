import { useEffect } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey, getGetStudentStatsQueryKey, getGetUeStatsQueryKey, getGetStatsSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Save } from "lucide-react";

const settingsSchema = z.object({
  passingGrade: z.coerce.number().min(0, "La note doit être positive").max(20, "La note maximum est 20"),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      passingGrade: 10,
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({ passingGrade: settings.passingGrade });
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsFormValues) => {
    updateSettings.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
          // Changing passing grade affects validation statuses everywhere
          queryClient.invalidateQueries({ queryKey: getGetStudentStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetUeStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsSummaryQueryKey() });
          
          toast({ title: "Succès", description: "Paramètres mis à jour. Les statuts ont été recalculés." });
        },
        onError: () => {
          toast({ title: "Erreur", description: "Impossible de mettre à jour les paramètres.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-foreground">Paramètres</h1>
        <p className="text-muted-foreground">Configuration globale du système d'évaluation.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif">Règles de validation</CardTitle>
          <CardDescription>
            Définissez le seuil de validation global pour l'université. La modification de cette valeur recalculera automatiquement tous les statuts (Validé/Ajourné) existants.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="passingGrade" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Note de passage (sur 20)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.25" min="0" max="20" className="max-w-[200px] text-lg font-mono" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" disabled={updateSettings.isPending} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Save className="mr-2 h-4 w-4" />
                  Enregistrer les modifications
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
