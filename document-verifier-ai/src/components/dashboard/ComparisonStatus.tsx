import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

interface ComparisonStatusProps {
  hasDiscrepancies: boolean;
}

export const ComparisonStatus = ({ hasDiscrepancies }: ComparisonStatusProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Estado del cotejo</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
          <div className="bg-destructive text-destructive-foreground p-2 rounded-lg">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-destructive mb-1">Discrepancias encontradas</p>
            <p className="text-sm text-muted-foreground">
              Se detectaron diferencias entre los documentos
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
