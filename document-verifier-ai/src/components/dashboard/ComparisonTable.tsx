import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileSpreadsheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ComparisonField } from "@/services/api";

interface ComparisonTableProps {
  data: ComparisonField[];
}

const defaultData: ComparisonField[] = [
  {
    campo: "notario",
    doc1: "RICARDO GOMEZ HERNANDEZ",
    doc2: "GOMEZ HERNANDEZ RICARDO",
    similitud: "80%",
  },
  {
    campo: "fecha_operacion",
    doc1: "10/02/2025",
    doc2: "10/02/2025",
    similitud: "70%",
  },
  {
    campo: "inmueble.direccion",
    doc1: "C/ BATALLA DE BELCHITE N° 6, 4° B en la localidad de ALCOBENDAS, provincia de MADRID.",
    doc2: "MADRID ALCOBENDAS CALLE BATALLA DE BELCHITE 6 4 B",
    similitud: "90%",
  },
  {
    campo: "inmueble.naturaleza",
    doc1: "VIVIENDA DISTINGUIDA CON LA LETRA B O CENTRO DE LA PLANTA CUARTA DE PISOS",
    doc2: "Vivienda",
    similitud: "60%",
  },
  {
    campo: "compradores.nombre",
    doc1: "DON JAVIER HERRERA FERNANDEZ",
    doc2: "HERRERA FERNANDEZ JAVIER",
    similitud: "80%",
  },
  {
    campo: "compradores.dni",
    doc1: "11223344E",
    doc2: "11223344E",
    similitud: "100%",
  },
  {
    campo: "vendedores.nombre",
    doc1: "DONA LUCIA MARTINEZ GARCIA",
    doc2: "PEREZ RODRIGUEZ ANA",
    similitud: "40%",
  },
  {
    campo: "vendedores.dni",
    doc1: "12345678B",
    doc2: "44332211D",
    similitud: "40%",
  },
  {
    campo: "sujeto_pasivo.nombre",
    doc1: "DON JAVIER HERRERA FERNANDEZ",
    doc2: "HERRERA FERNANDEZ JAVIER",
    similitud: "80%",
  },
  {
    campo: "sujeto_pasivo.dni",
    doc1: "11223344E",
    doc2: "11223344E",
    similitud: "100%",
  },
  {
    campo: "concepto_operacion",
    doc1: "COMPRAVENTA",
    doc2: "COMPRAVENTA",
    similitud: "100%",
  },
];

export const ComparisonTable = ({ data }: ComparisonTableProps) => {
  const comparisonData = data.length > 0 ? data : defaultData;
  
  const handleExportExcel = () => {
    // Static export functionality
    alert("Función de exportación a Excel (estática)");
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            <CardTitle>Tabla comparativa</CardTitle>
          </div>
          <Button onClick={handleExportExcel} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Descargar Excel
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">Variable</TableHead>
                <TableHead className="font-semibold">Documento 1</TableHead>
                <TableHead className="font-semibold">Documento 2</TableHead>
                <TableHead className="font-semibold text-center">Similitud</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparisonData.map((row, index) => (
                <TableRow key={index} className="hover:bg-muted/30">
                  <TableCell className="font-medium">{row.campo}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{row.doc1}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{row.doc2}</TableCell>
                  <TableCell className="text-center">
                    <Badge 
                      variant="outline" 
                      className={
                        row.similitud === "100%" 
                          ? "bg-success/10 text-success border-success/20" 
                          : "bg-primary/10 text-primary border-primary/20"
                      }
                    >
                      {row.similitud}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
