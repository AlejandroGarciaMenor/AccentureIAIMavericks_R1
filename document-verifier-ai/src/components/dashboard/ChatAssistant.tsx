import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MessageCircle, Send } from "lucide-react";
import { chatWithModel } from "@/services/api";
import { DocumentData } from "@/services/api";

interface Message {
  text: string;
  isUser: boolean;
}

interface ChatAssistantProps {
  // texto de contexto ya preparado (opcional)
  contextText?: string;
  // o pasar documentos parseados para generar contexto automáticamente
  doc1?: DocumentData | null;
  doc2?: DocumentData | null;
}

export const ChatAssistant = ({ contextText, doc1, doc2 }: ChatAssistantProps) => {
   const [messages, setMessages] = useState<Message[]>([]);
   const [inputValue, setInputValue] = useState("");
   const [loading, setLoading] = useState(false);

   const buildContext = (): string => {
    // Priority: explicit contextText -> extracted_preview from docs -> JSON of parsed docs
    if (contextText && contextText.trim().length > 0) return contextText.trim();
    const parts: string[] = [];
    if (doc1 && (doc1 as any).extracted_preview) parts.push(`Documento 1 (preview):\n${(doc1 as any).extracted_preview}`);
    if (doc2 && (doc2 as any).extracted_preview) parts.push(`Documento 2 (preview):\n${(doc2 as any).extracted_preview}`);
    if (parts.length === 0) {
      if (doc1) parts.push(`Documento 1 (JSON):\n${JSON.stringify(doc1, null, 2)}`);
      if (doc2) parts.push(`Documento 2 (JSON):\n${JSON.stringify(doc2, null, 2)}`);
    }
    const ctx = parts.join("\n\n");
    // Truncate to avoid token limits
    const MAX_CHARS = 3000;
    return ctx.length > MAX_CHARS ? ctx.slice(0, MAX_CHARS) : ctx;
   };

  const handleSendMessage = async () => {
    const question = inputValue.trim();
    if (!question) return;

    // add user message locally
    const newUserMsg: Message = { text: question, isUser: true };
    setMessages((m) => [...m, newUserMsg]);
    setInputValue("");
    setLoading(true);

    try {
      // Optionally include context: you can pass extracted text or parsed JSON from state
      // For now send empty context (or customize to pass doc previews)
      const context = buildContext();// TODO: inject extracted previews or parsed JSON when available
      const answer = await chatWithModel(question, context);

      const botMsg: Message = { text: answer, isUser: false };
      setMessages((m) => [...m, botMsg]);
    } catch (err) {
      const errMsg: Message = {
        text: 'Error contacting model. Revisa la consola.',
        isUser: false,
      };
      setMessages((m) => [...m, errMsg]);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSendMessage();
  };

  return (
    <Card className="h-[calc(100vh-12rem)] flex flex-col sticky top-24">
      <CardHeader>
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-primary" />
          <CardTitle>Asistente de análisis</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  Haz una pregunta sobre los documentos
                </p>
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-2 ${
                    message.isUser
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="Escribe tu pregunta..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
          />
          <Button onClick={handleSendMessage} size="icon" disabled={loading}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};