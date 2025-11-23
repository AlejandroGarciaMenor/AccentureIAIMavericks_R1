import { useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Upload, X, Loader2 } from "lucide-react";

interface DocumentUploadProps {
  doc1: File | null;
  doc2: File | null;
  processing: boolean;
  onUpload: (docNumber: 1 | 2, file: File) => void;
  onRemove: (docNumber: 1 | 2) => void;
}

export const DocumentUpload = ({ doc1, doc2, processing, onUpload, onRemove }: DocumentUploadProps) => {
  const file1InputRef = useRef<HTMLInputElement>(null);
  const file2InputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (docNumber: 1 | 2) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(docNumber, file);
    }
  };

  const formatFileSize = (bytes: number) => {
    return (bytes / 1024).toFixed(2) + " KB";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-primary" />
          <CardTitle>Carga de documentos</CardTitle>
        </div>
        <CardDescription>Adjunta los dos documentos que deseas cotejar</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Document 1 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Documento 1</label>
          {!doc1 ? (
            <div
              onClick={() => file1InputRef.current?.click()}
              className="border-2 border-dashed border-upload-border bg-upload-bg rounded-lg p-8 text-center cursor-pointer hover:bg-upload-bg/70 transition-colors"
            >
              <Upload className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Haz clic para seleccionar un archivo
              </p>
            </div>
          ) : (
            <div className="border-2 border-upload-border bg-upload-bg rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">{doc1.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(doc1.size)}</p>
                </div>
              </div>
              {!processing && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(1)}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
          <input
            ref={file1InputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileChange(1)}
            className="hidden"
          />
        </div>

        {/* Document 2 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Documento 2</label>
          {!doc2 ? (
            <div
              onClick={() => file2InputRef.current?.click()}
              className="border-2 border-dashed border-upload-border bg-upload-bg rounded-lg p-8 text-center cursor-pointer hover:bg-upload-bg/70 transition-colors"
            >
              <Upload className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Haz clic para seleccionar un archivo
              </p>
            </div>
          ) : (
            <div className="border-2 border-upload-border bg-upload-bg rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">{doc2.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(doc2.size)}</p>
                </div>
              </div>
              {!processing && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(2)}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
          <input
            ref={file2InputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileChange(2)}
            className="hidden"
          />
        </div>

        {processing && (
          <div className="bg-muted rounded-lg p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">Procesando documentos...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
