import { useGetStatsSummary, useGetStudentStats, useGetUeStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, FileText, Percent, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetStatsSummary();
  const { data: studentStats, isLoading: isLoadingStudentStats } = useGetStudentStats();
  const { data: ueStats, isLoading: isLoadingUeStats } = useGetUeStats();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Tableau de bord</h1>
        <p className="text-muted-foreground mt-2">Aperçu général des statistiques académiques de l'université.</p>
      </div>

      {isLoadingSummary ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-12 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : summary ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <StatCard title="Total Étudiants" value={summary.totalStudents.toString()} icon={Users} />
          <StatCard title="Total UEs" value={summary.totalUes.toString()} icon={BookOpen} />
          <StatCard title="Total Notes" value={summary.totalGrades.toString()} icon={FileText} />
          <StatCard title="Taux de Réussite" value={`${summary.passRate.toFixed(1)}%`} icon={Percent} />
          <StatCard title="Moyenne Générale" value={`${summary.averageGrade.toFixed(2)}/20`} icon={Target} />
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif">Performance des Étudiants</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingStudentStats ? (
              <Skeleton className="h-64 w-full" />
            ) : studentStats?.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">Aucune donnée disponible.</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Étudiant</TableHead>
                      <TableHead>Matricule</TableHead>
                      <TableHead className="text-right">Moyenne</TableHead>
                      <TableHead className="text-right">Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {studentStats?.slice(0, 10).map((stat) => (
                      <TableRow key={stat.studentId}>
                        <TableCell className="font-medium">{stat.firstName} {stat.lastName}</TableCell>
                        <TableCell className="text-muted-foreground">{stat.matricule}</TableCell>
                        <TableCell className="text-right font-mono">{stat.average.toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={stat.validated ? "default" : "destructive"} className={stat.validated ? "bg-secondary text-secondary-foreground" : ""}>
                            {stat.validated ? "Validé" : "Ajourné"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif">Performance des UEs</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingUeStats ? (
              <Skeleton className="h-64 w-full" />
            ) : ueStats?.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">Aucune donnée disponible.</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead className="text-right">Moyenne</TableHead>
                      <TableHead className="text-right">Taux Réussite</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ueStats?.slice(0, 10).map((stat) => (
                      <TableRow key={stat.ueId}>
                        <TableCell className="font-medium">{stat.code}</TableCell>
                        <TableCell>{stat.name}</TableCell>
                        <TableCell className="text-right font-mono">{stat.average.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono">{stat.passRate.toFixed(0)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon }: { title: string; value: string; icon: any }) {
  return (
    <Card className="border-border shadow-sm hover-elevate transition-all">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-primary" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}
