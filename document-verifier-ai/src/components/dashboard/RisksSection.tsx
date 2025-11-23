import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

export const RisksSection = () => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-destructive" />
          <CardTitle className="text-destructive">Posibles riesgos</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground leading-relaxed">
          Diferencias entre documentos pueden generar riesgos como errores en la identificación del 
          inmueble, dudas sobre quién es realmente el comprador o el vendedor, inconsistencias en los 
          porcentajes de propiedad y posibles problemas en impuestos o Registro de la Propiedad. Esto 
          es peligroso porque puede invalidar trámites, causar reclamaciones y comprometer la seguridad 
          jurídica de la operación.
        </p>
      </CardContent>
    </Card>
  );
};
