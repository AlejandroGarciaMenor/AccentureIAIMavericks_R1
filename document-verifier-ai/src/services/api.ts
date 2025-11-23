const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export interface DocumentData {
  notario: string;
  fecha_operacion: string;
  inmueble: {
    direccion: string;
    naturaleza: string;
  };
  compradores: Array<{
    nombre: string;
    dni: string;
    porcentaje_propiedad_transmitida: string;
  }>;
  vendedores: Array<{
    nombre: string;
    dni: string;
    porcentaje_propiedad_transmitida: string;
  }>;
  sujeto_pasivo: {
    nombre: string;
    dni: string;
  };
  concepto_operacion: string;
}

export interface ComparisonField {
  campo: string;
  doc1: string;
  doc2: string;
  similitud: string;
}

export interface ComparisonResponse {
  success: boolean;
  comparison: string;
  fields?: ComparisonField[];
  hasDiscrepancies?: boolean;
  summary?: string;
}

export const uploadDocument = async (file: File): Promise<{ 
  data: DocumentData; 
  comparison?: string;
  documents_count?: number;
  doc1?: any;
  doc2?: any;
}> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    body: formData,
    credentials: 'include', // Para enviar cookies de sesión
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Error al procesar el documento');
  }

  const result = await response.json();
  return {
    data: result.data,
    comparison: result.comparison,
    documents_count: result.documents_count,
    doc1: result.doc1,
    doc2: result.doc2
  };
};

export const uploadDocuments = async (files: File[]): Promise<{ success: boolean; documents: any[]; comparison?: string }> => {
  const formData = new FormData();
  for (const f of files) {
    formData.append('files', f);
  }

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Error al subir documentos');
  }

  const result = await response.json();
  return {
    success: !!result.success,
    documents: result.documents || [],
    comparison: result.comparison || result.comparison_raw
  };
};

export const compareDocuments = async (
  doc1: DocumentData,
  doc2: DocumentData,
  comparisonText?: string
): Promise<ComparisonResponse> => {
  let resultText = comparisonText;
  
  // Si no se proporciona el texto de comparación, llamar al endpoint
  if (!resultText) {
    const response = await fetch(`${API_BASE_URL}/api/compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ doc1, doc2 }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error al comparar documentos');
    }

    const result = await response.json();
    resultText = result.comparison;
  }
  
  // Parse the comparison text to extract structured data
  const fields = parseComparisonText(resultText);
  const hasDiscrepancies = fields.some(f => {
    const similarity = parseInt(f.similitud);
    return similarity < 70;
  });
  
  // Extract summary from conclusion
  const summaryMatch = resultText.match(/3\.\s*Conclusión general[:\s]*([\s\S]*?)$/i);
  const summary = summaryMatch ? summaryMatch[1].trim() : resultText;

  return {
    success: true,
    comparison: resultText,
    fields,
    hasDiscrepancies,
    summary
  };
};

// Helper function to parse the LLM comparison response into structured fields
const parseComparisonText = (text: string): ComparisonField[] => {
  const fields: ComparisonField[] = [];
  
  // Split by campo: to find each field comparison
  const fieldBlocks = text.split(/campo:\s*/i).slice(1);
  
  for (const block of fieldBlocks) {
    const lines = block.split('\n').filter(l => l.trim());
    
    let campo = '';
    let doc1 = '';
    let doc2 = '';
    let similitud = '';
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // First line is the campo name
      if (!campo && !trimmed.includes(':')) {
        campo = trimmed;
        continue;
      }
      
      if (trimmed.startsWith('valor_documento_1:')) {
        doc1 = trimmed.replace('valor_documento_1:', '').trim();
      } else if (trimmed.startsWith('valor_documento_2:')) {
        doc2 = trimmed.replace('valor_documento_2:', '').trim();
      } else if (trimmed.startsWith('similitud_estimada:')) {
        similitud = trimmed.replace('similitud_estimada:', '').trim();
      }
      
      // Stop at next section
      if (trimmed.match(/^(explicación|motivo_de_no_equivalencia):/i)) {
        break;
      }
    }
    
    if (campo && similitud) {
      fields.push({ campo, doc1, doc2, similitud });
    }
  }
  
  return fields;
};

export const chatWithModel = async (question: string, context?: string): Promise<string> => {
  const body = { question, context: context || '' };
  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'include',
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown' }));
    throw new Error(err.error || 'Chat request failed');
  }

  const data = await res.json();
  return data.answer || '';
};

export const checkHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
};
