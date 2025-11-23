import { useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DocumentUpload } from "@/components/dashboard/DocumentUpload";
import { ComparisonStatus } from "@/components/dashboard/ComparisonStatus";
import { AnalysisSummary } from "@/components/dashboard/AnalysisSummary";
import { ComparisonTable } from "@/components/dashboard/ComparisonTable";
import { ChatAssistant } from "@/components/dashboard/ChatAssistant";
import { uploadDocument, uploadDocuments, compareDocuments, DocumentData, ComparisonField } from "@/services/api";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [doc1, setDoc1] = useState<File | null>(null);
  const [doc2, setDoc2] = useState<File | null>(null);
  const [doc1Data, setDoc1Data] = useState<DocumentData | null>(null);
  const [doc2Data, setDoc2Data] = useState<DocumentData | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [comparisonFields, setComparisonFields] = useState<ComparisonField[]>([]);
  const [hasDiscrepancies, setHasDiscrepancies] = useState(false);
  const [summary, setSummary] = useState<string>("");
  const { toast } = useToast();

  const handleDocumentUpload = async (docNumber: 1 | 2, file: File) => {
    // Guardar archivo en estado; si ya existe el otro, enviar ambos
    if (docNumber === 1) {
      setDoc1(file);
    } else {
      setDoc2(file);
    }

    const other = docNumber === 1 ? doc2 : doc1;
    if (!other) {
      // Aún falta el segundo archivo. Esperar.
      toast({
        title: "Documento cargado",
        description: `Documento ${docNumber} cargado. Selecciona el segundo documento para procesar ambos.`,
      });
      return;
    }

    setProcessing(true);
    try {
      // Mantener orden lógico: doc1, doc2
      const filesToSend = docNumber === 1 ? [file, other as File] : [other as File, file];
      const result = await uploadDocuments(filesToSend);

      const docs = result.documents || [];
      if (docs[0]) setDoc1Data(docs[0].data || null);
      if (docs[1]) setDoc2Data(docs[1].data || null);

      if (result.comparison && docs[0] && docs[1]) {
        const comparison = await compareDocuments(docs[0].data, docs[1].data, result.comparison);
        setComparisonFields(comparison.fields || []);
        setHasDiscrepancies(!!comparison.hasDiscrepancies);
        setSummary(comparison.summary || "");
        setShowResults(true);
        toast({
          title: "¡Comparación completada!",
          description: "Los documentos han sido comparados exitosamente",
        });
      } else {
        setShowResults(true);
        toast({
          title: "Documentos procesados",
          description: "Se procesaron los documentos. No hay comparación disponible.",
        });
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "No se pudo procesar los documentos. Revisa la consola.",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveDocument = (docNumber: 1 | 2) => {
    if (docNumber === 1) {
      setDoc1(null);
      setDoc1Data(null);
    } else {
      setDoc2(null);
      setDoc2Data(null);
    }
    setShowResults(false);
    setComparisonFields([]);
  };

  // Construir contexto resumen corto que puede pasarse al chat (opcional)
  const combinedContext = (() => {
    // prefer previews
    const p1 = (doc1Data as any)?.extracted_preview || (doc1Data ? JSON.stringify(doc1Data, null, 2) : "");
    const p2 = (doc2Data as any)?.extracted_preview || (doc2Data ? JSON.stringify(doc2Data, null, 2) : "");
    const combined = [p1, p2].filter(Boolean).join("\n\n---\n\n");
    return combined;
  })();

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - 2/3 */}
          <div className="lg:col-span-2 space-y-6">
            <DocumentUpload
              doc1={doc1}
              doc2={doc2}
              processing={processing}
              onUpload={handleDocumentUpload}
              onRemove={handleRemoveDocument}
            />

            {showResults && (
              <>
                <ComparisonStatus hasDiscrepancies={hasDiscrepancies} />
                <AnalysisSummary summary={summary} />
                <ComparisonTable data={comparisonFields} />
              </>
            )}
          </div>

          {/* Chat Assistant - 1/3 */}
          <div className="lg:col-span-1">
            <ChatAssistant contextText={combinedContext} doc1={doc1Data} doc2={doc2Data} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
