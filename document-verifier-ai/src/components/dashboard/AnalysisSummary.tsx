import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

interface AnalysisSummaryProps {
  summary: string;
}

export const AnalysisSummary = ({ summary }: AnalysisSummaryProps) => {
  const defaultSummary = "El cotejo muestra una coincidencia muy elevada en los datos personales de compradores y vendedores, así como en la identificación del inmueble y su domicilio, lo que indica que ambas fuentes describen esencialmente la misma transmisión. Las principales discrepancias se concentran en aspectos formales: el notario está identificado de forma distinta, la fecha de operación cambia y desaparecen los porcentajes de propiedad en el documento 2. También faltan referencias catastrales y datos registrales en ambos, lo que limita la completitud informativa. En conjunto, la información coincide en lo sustancial, pero el documento 2 está simplificado y pierde detalle jurídico relevante.";
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <CardTitle>Resumen del análisis</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground leading-relaxed">
          {summary || defaultSummary}
        </p>
      </CardContent>
    </Card>
  );
};
