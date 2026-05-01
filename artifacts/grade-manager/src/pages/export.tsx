import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  useListUes,
  useListStudents,
  useListGrades,
  useGetSettings,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FileDown, BookOpen } from "lucide-react";

const CYCLE_LABELS: Record<string, string> = { licence: "Licence", master: "Master" };
const TYPE_LABELS: Record<string, string> = { jour: "Cours du Jour", soir: "Cours du Soir" };

export default function Export() {
  const [selectedUeId, setSelectedUeId] = useState<number | null>(null);
  const [filterCycle, setFilterCycle] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");

  const { data: ues, isLoading: loadingUes } = useListUes();
  const { data: students, isLoading: loadingStudents } = useListStudents();
  const { data: grades, isLoading: loadingGrades } = useListGrades();
  const { data: settings, isLoading: loadingSettings } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() },
  });

  const passingGrade = settings?.passingGrade ?? 10;

  const filteredUes = ues?.filter((u) => {
    if (filterCycle !== "all" && u.cycle !== filterCycle) return false;
    if (filterType !== "all" && u.courseType !== filterType) return false;
    return true;
  }) ?? [];

  const selectedUe = ues?.find((u) => u.id === selectedUeId) ?? null;

  const ueGrades = grades?.filter((g) => g.ueId === selectedUeId) ?? [];

  const ueRows = ueGrades.map((g) => {
    const student = students?.find((s) => s.id === g.studentId);
    return {
      gradeId: g.id,
      matricule: student?.matricule ?? "",
      name: student ? `${student.lastName} ${student.firstName}` : "Inconnu",
      cycle: student?.cycle ?? "",
      courseType: student?.courseType ?? "",
      note1: g.note1,
      note2: g.note2,
      value: g.value,
      validated: g.value >= passingGrade,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  const handleExportPdf = () => {
    if (!selectedUe) return;

    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header block
    doc.setFillColor(15, 23, 42); // navy
    doc.rect(0, 0, pageWidth, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("UNIVERSITÉ PRIVÉE — RELEVÉ DES NOTES", pageWidth / 2, 12, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`${CYCLE_LABELS[selectedUe.cycle]} | ${TYPE_LABELS[selectedUe.courseType]}`, pageWidth / 2, 20, { align: "center" });
    doc.text(`Généré le ${new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}`, pageWidth / 2, 26, { align: "center" });

    // UE info box
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(`UE : ${selectedUe.code} — ${selectedUe.name}`, 14, 40);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(`Coefficient : ${selectedUe.coefficient}   |   Seuil de validation : ${passingGrade}/20`, 14, 46);

    // Table
    const tableRows = ueRows.map((r, idx) => [
      (idx + 1).toString(),
      r.matricule,
      r.name,
      CYCLE_LABELS[r.cycle] ?? r.cycle,
      TYPE_LABELS[r.courseType] ?? r.courseType,
      r.note1.toFixed(2),
      r.note2 !== null && r.note2 !== undefined ? r.note2.toFixed(2) : "—",
      r.value.toFixed(2),
      r.validated ? "Validé" : "Ajourné",
    ]);

    autoTable(doc, {
      startY: 52,
      head: [["N°", "Matricule", "Nom & Prénom", "Cycle", "Type", "Note 1", "Note 2", "Moyenne", "Statut"]],
      body: tableRows,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 215, 0],
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        1: { halign: "center", cellWidth: 28 },
        2: { cellWidth: 60 },
        3: { halign: "center", cellWidth: 22 },
        4: { halign: "center", cellWidth: 26 },
        5: { halign: "center", cellWidth: 22 },
        6: { halign: "center", cellWidth: 22 },
        7: { halign: "center", cellWidth: 24, fontStyle: "bold" },
        8: { halign: "center", cellWidth: 22 },
      },
      didDrawCell: (data) => {
        if (data.column.index === 8 && data.section === "body") {
          const val = data.cell.raw as string;
          if (val === "Validé") {
            doc.setTextColor(0, 120, 60);
          } else {
            doc.setTextColor(200, 30, 30);
          }
        }
      },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 14, right: 14 },
    });

    // Summary footer
    const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
    const validated = ueRows.filter((r) => r.validated).length;
    const total = ueRows.length;
    const avg = total > 0 ? ueRows.reduce((acc, r) => acc + r.value, 0) / total : 0;

    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Total étudiants : ${total}   |   Validés : ${validated}   |   Ajournés : ${total - validated}   |   Moyenne UE : ${avg.toFixed(2)}/20   |   Taux de réussite : ${total > 0 ? ((validated / total) * 100).toFixed(1) : 0}%`,
      14,
      finalY
    );

    // Page number
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i} / ${pageCount}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 8, { align: "right" });
    }

    const filename = `notes_${selectedUe.code}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(filename);
  };

  const isLoading = loadingUes || loadingStudents || loadingGrades || loadingSettings;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Export PDF</h1>
        <p className="text-muted-foreground mt-1">Générez un relevé de notes par Unité d'Enseignement.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[300px_1fr]">
        {/* UE Selector panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-base">Sélectionner une UE</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider block mb-1">Cycle</label>
                <Select value={filterCycle} onValueChange={(v) => { setFilterCycle(v); setSelectedUeId(null); }}>
                  <SelectTrigger data-testid="export-filter-cycle"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les cycles</SelectItem>
                    <SelectItem value="licence">Licence</SelectItem>
                    <SelectItem value="master">Master</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider block mb-1">Type de cours</label>
                <Select value={filterType} onValueChange={(v) => { setFilterType(v); setSelectedUeId(null); }}>
                  <SelectTrigger data-testid="export-filter-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les types</SelectItem>
                    <SelectItem value="jour">Cours du Jour</SelectItem>
                    <SelectItem value="soir">Cours du Soir</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-2 border-t border-border space-y-1">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
                ) : filteredUes.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3 text-center">Aucune UE trouvée</p>
                ) : filteredUes.map((u) => {
                  const ueGradeCount = grades?.filter((g) => g.ueId === u.id).length ?? 0;
                  const isSelected = selectedUeId === u.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUeId(u.id)}
                      data-testid={`ue-select-${u.id}`}
                      className={`w-full text-left rounded-md px-3 py-2.5 transition-colors border text-sm ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card hover:bg-accent border-transparent hover:border-border"
                      }`}
                    >
                      <div className="font-semibold">{u.code}</div>
                      <div className={`text-xs mt-0.5 ${isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                        {u.name}
                      </div>
                      <div className={`text-xs mt-1 ${isSelected ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        <BookOpen className="inline h-3 w-3 mr-1" />
                        {CYCLE_LABELS[u.cycle]} · {TYPE_LABELS[u.courseType]} · {ueGradeCount} note{ueGradeCount !== 1 ? "s" : ""}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview + Export */}
        <div className="space-y-4">
          {!selectedUe ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground gap-3">
                <FileDown className="h-12 w-12 opacity-30" />
                <p className="font-medium">Sélectionnez une UE pour prévisualiser et exporter les notes.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div>
                    <CardTitle className="font-serif">{selectedUe.code} — {selectedUe.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {CYCLE_LABELS[selectedUe.cycle]} · {TYPE_LABELS[selectedUe.courseType]} · Coeff. {selectedUe.coefficient} · Seuil {passingGrade}/20
                    </p>
                  </div>
                  <Button
                    onClick={handleExportPdf}
                    disabled={ueRows.length === 0}
                    data-testid="button-export-pdf"
                    className="shrink-0"
                  >
                    <FileDown className="mr-2 h-4 w-4" />
                    Exporter en PDF
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {ueRows.length === 0 ? (
                    <div className="py-12 text-center text-muted-foreground text-sm">
                      Aucune note enregistrée pour cette UE.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Matricule</TableHead>
                          <TableHead>Nom & Prénom</TableHead>
                          <TableHead>Cycle</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Note 1</TableHead>
                          <TableHead className="text-right">Note 2</TableHead>
                          <TableHead className="text-right">Moyenne</TableHead>
                          <TableHead className="text-center">Statut</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ueRows.map((row) => (
                          <TableRow key={row.gradeId} data-testid={`export-row-${row.gradeId}`}>
                            <TableCell className="font-mono text-sm text-muted-foreground">{row.matricule}</TableCell>
                            <TableCell className="font-medium">{row.name}</TableCell>
                            <TableCell><Badge variant="outline">{CYCLE_LABELS[row.cycle]}</Badge></TableCell>
                            <TableCell><Badge variant="outline">{TYPE_LABELS[row.courseType]}</Badge></TableCell>
                            <TableCell className="text-right font-mono">{row.note1.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono text-muted-foreground">
                              {row.note2 !== null && row.note2 !== undefined ? row.note2.toFixed(2) : "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <span className="font-bold font-mono text-base">{row.value.toFixed(2)}</span>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                className={row.validated
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-red-100 text-red-800 border-red-200 hover:bg-red-100"}
                                variant="outline"
                              >
                                {row.validated ? "Validé" : "Ajourné"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              {ueRows.length > 0 && (
                <Card className="bg-muted/40">
                  <CardContent className="pt-4 pb-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-center">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Étudiants</p>
                        <p className="font-bold text-lg">{ueRows.length}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Validés</p>
                        <p className="font-bold text-lg text-emerald-700">{ueRows.filter((r) => r.validated).length}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Ajournés</p>
                        <p className="font-bold text-lg text-red-700">{ueRows.filter((r) => !r.validated).length}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Moyenne UE</p>
                        <p className="font-bold text-lg">
                          {(ueRows.reduce((acc, r) => acc + r.value, 0) / ueRows.length).toFixed(2)}/20
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
