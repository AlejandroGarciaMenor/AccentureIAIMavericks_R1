from flask import Flask, request, jsonify, session
from flask_cors import CORS
from pdf2image import convert_from_path
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
from huggingface_hub import InferenceClient
import json
import os
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)
CORS(app, supports_credentials=True, resources={r"/*": {"origins": ["http://localhost:5173","http://localhost:8080"]}})

app.config.update(
     SESSION_COOKIE_SAMESITE="Lax",
     SESSION_COOKIE_SECURE=False,
     SESSION_PERMANENT=False
)

# Configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf'}
HF_TOKEN = os.getenv("HF_TOKEN")  # ahora se lee desde .env
if not HF_TOKEN:
    raise RuntimeError("HF_TOKEN no encontrado en el entorno. Añade .env o exporta la variable.")
PLOPPER_PATH = r"C:\plopper\Library\bin"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Necesario para usar sesiones en Flask
app.secret_key = "supersecretkey123"

# Clave para almacenar temporalmente documentos extraídos en sesión
TEMP_DOCUMENTS_KEY = 'uploaded_docs'

client = InferenceClient(token=HF_TOKEN)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_text_from_pdf(pdf_path):
    """
    Extrae texto de un archivo PDF usando OCR.
    """
    os.environ['PATH'] += os.pathsep + PLOPPER_PATH
    extracted_text = ""
    print(f"Converting '{pdf_path}' to images...")
    images = convert_from_path(pdf_path, poppler_path=PLOPPER_PATH)
    print(f"'{pdf_path}' converted to {len(images)} images.")
    print(f"Extracting text from {len(images)} images...")
    
    for i, image in enumerate(images):
        text = pytesseract.image_to_string(image)
        extracted_text += text + "\n"
        print(f"Processed image {i+1}/{len(images)}")
    
    print("Text extraction complete.")
    return extracted_text

def extraer_campos_llm_2(texto):
    print("📤 Enviando prompt al modelo...")
    prompt_content = f"""
Eres un sistema experto en análisis documental notarial de escrituras y liquidaciones de impuestos.
Extrae SOLO la información que aparece literalmente en el texto siguiente.

Tu trabajo es sacar las siguientes variables: Notario, fecha de operacion (formato dd/mm/aaaa), 
direccion del inmueble y su naturaleza, dni y nombre de los compradores (si es mas de uno dividelo en dos filas),
dni y nombre de los vendedores (si es mas de uno dividelo en dos filas), % de la propiedad transmitida, 
el sujeto pasivo que es el comprador, el concepto de la operacion.

Devuelve SIEMPRE un JSON con la siguiente estructura EXACTA:
{{
  "notario": "",
  "fecha_operacion": "",
  "inmueble": {{
    "direccion": "",
    "naturaleza": ""
  }},
  "compradores": [
    {{
      "nombre": "",
      "dni": "",
      "porcentaje_propiedad_transmitida": ""
    }}
  ],
  "vendedores": [
    {{
      "nombre": "",
      "dni": "",
      "porcentaje_propiedad_transmitida": ""
    }}
  ],
  "sujeto_pasivo": {{
    "nombre": "",
    "dni": ""
  }},
  "concepto_operacion": ""
}}

Reglas:
- No inventes datos.
- Si un dato no está en el texto, déjalo vacío "".
- Responde SOLO con el JSON, nada más.

TEXTO:
<<<
{texto}
>>>
"""
    
    messages = [{"role": "user", "content": prompt_content}]
    response = client.chat.completions.create(
        model="meta-llama/Llama-3.1-8B-Instruct",
        messages=messages,
        max_tokens=800,
        temperature=0,
    )
    print("Respuesta LLM cruda:", response.choices[0].message.content)
    return response.choices[0].message.content

def compare_json_with_llm(json1_str, json2_str):
    print("Enviando prompt de comparacion al modelo...", flush=True)
    prompt_content = f"""
Quiero que compares de forma inteligente y semántica los dos JSON que te proporcionaré.
Tu objetivo es determinar si cada campo corresponde a la misma entidad real aunque difiera en formato, orden, estilo o longitud.

INSTRUCCIONES DE INTERPRETACIÓN INTELIGENTE

Debes aplicar las siguientes reglas:

1. Coincidencia de nombres personales
Dos nombres se consideran equivalentes si:
contienen los mismos apellidos, aunque estén en distinto orden,
uno incluye tratamiento ("Don", "Doña") y el otro no,
uno incluye DNI y el otro no,
hay pequeñas variaciones de acento o mayúsculas/minúsculas.

Ejemplos equivalentes:
"DON CARLOS LOPEZ MARTINEZ"
"LOPEZ MARTINEZ CARLOS"
"Carlos López Martínez (DNI 12345678B)"

2. Coincidencia de direcciones
Considera equivalentes dos direcciones si:
comparten calle, número y puerta,
una tiene más contexto (ciudad/provincia) y otra menos,
hay diferencias menores de formato ("C/", "CALLE", "CL"),
el orden cambia.

Ejemplo equivalente:
"C/ BATALLA DE BELCHITE N° 6, 4° B"
"CALLE BATALLA DE BELCHITE 6 4B MADRID ALCOBENDAS"

3. Coincidencia de conceptos
Considera equivalentes si representan la misma operación aunque cambie la descripción.

Ejemplo equivalente:
"COMPRAVENTA"
"001-Compraventa bienes inmuebles"

4. Coincidencia basada en similitud
Para cada campo calcula mentalmente una similitud del 0 al 100% basándote en:
estructura, significado, coincidencias parciales, normalización de texto (quitar mayúsculas, símbolos, tildes).

5. Umbral
Considera dos valores como "coincidentes" si la similitud ≥ 70%.
Por debajo de 70%, indícalo como discrepancia relevante.

FORMATO DE SALIDA OBLIGATORIO

Devuélveme este formato:

1. Coincidencias (similitud ≥ 70%)
campo: 
valor_documento_1: ...
valor_documento_2: ...
similitud_estimada: XX%
explicación: breve motivo semántico de equivalencia

2. Diferencias relevantes (similitud < 70%)
campo:
valor_documento_1: ...
valor_documento_2: ...
similitud_estimada: XX%
motivo_de_no_equivalencia: ...

3. Conclusión general
Un dictamen final indicando si ambos JSON representan:
la misma operación, operaciones muy parecidas, o documentos incompatibles.

JSON del Documento 1 (Escritura):
```json
{json1_str}
```

JSON del Documento 2 (Autoliquidacion):
```json
{json2_str}
```

Compara estos dos JSON y genera un resumen de sus diferencias y similitudes significativas:
"""
    
    messages = [{"role": "user", "content": prompt_content}]
    response = client.chat.completions.create(
        model="meta-llama/Llama-3.1-8B-Instruct",
        messages=messages,
        max_tokens=800,
        temperature=0,
    )
    print("Respuesta LLM de comparacion:", response.choices[0].message.content)
    return response.choices[0].message.content

# ...existing code...
@app.route('/api/upload', methods=['POST'])
def upload_file():
    """
    Procesa uno o varios archivos en la misma petición.
    Si recibe >= 2 archivos en 'files', procesa OCR+LLM para cada uno
    y ejecuta la comparación entre los dos primeros, devolviendo todo en la respuesta.
    """
    print("\n=== INICIO UPLOAD ===")

    files = request.files.getlist('files')
    # Backwards compatibility: allow single 'file'
    if not files:
        if 'file' in request.files:
            files = [request.files['file']]
        else:
            print("No se encontró 'file' o 'files' en la petición")
            return jsonify({'error': 'No file provided'}), 400

    results = []
    saved_paths = []

    try:
        for file in files:
            if not file or file.filename == '' or not allowed_file(file.filename):
                print(" Archivo inválido o no permitido:", getattr(file, 'filename', None))
                continue

            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            saved_paths.append(filepath)
            print(f" Archivo guardado: {filename}")

            # OCR
            print(f" Iniciando OCR para: {filename}")
            extracted_text = extract_text_from_pdf(filepath)
            print(f" OCR completado. Texto extraído: {len(extracted_text)} caracteres")

            # LLM extraction
            print(f" Iniciando extracción LLM para: {filename}")
            json_result_text = extraer_campos_llm_2(extracted_text)
            print(f" LLM completado")

            try:
                parsed_data = json.loads(json_result_text)
                print(" JSON parsed")
            except Exception as e:
                print(f" Error parseando JSON del LLM para {filename}: {e}")
                parsed_data = {}

            results.append({
                "filename": filename,
                "data": parsed_data,
                "llm_raw": json_result_text,
                "extracted_preview": extracted_text[:1200]
            })

        if not results:
            return jsonify({'error': 'No valid files processed'}), 400

        payload = {'success': True, 'documents': results}

        # Comparar primero y segundo documento si hay al menos 2 en la misma petición
        if len(results) >= 2:
            print(" Se detectaron >=2 documentos en la petición. Iniciando comparación...")
            doc1_data = results[0]['data']
            doc2_data = results[1]['data']

            json1_str = json.dumps(doc1_data, ensure_ascii=False, indent=2)
            json2_str = json.dumps(doc2_data, ensure_ascii=False, indent=2)

            comparison_result = compare_json_with_llm(json1_str, json2_str)

            payload['comparison'] = comparison_result
            payload['doc1'] = results[0]
            payload['doc2'] = results[1]

            print(" Comparación completada")

        print("=== FIN UPLOAD ===\n")
        return jsonify(payload)

    except Exception as e:
        print(f" ERROR: {str(e)}")
        return jsonify({'error': str(e)}), 500

    finally:
        # Limpiar archivos temporales
        for p in saved_paths:
            try:
                if os.path.exists(p):
                    os.remove(p)
                    print(f"🗑️ Archivo temporal eliminado: {p}")
            except Exception:
                pass


@app.route('/api/compare', methods=['POST'])
def compare_documents():
    """
    Recibe JSON con 'doc1' y 'doc2' (pueden ser dicts).
    Devuelve el resultado de compare_json_with_llm.
    """
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Missing body'}), 400

    if 'doc1' not in data or 'doc2' not in data:
        return jsonify({'error': 'Missing documents (doc1/doc2)'}), 400

    try:
        json1_str = json.dumps(data['doc1'], ensure_ascii=False, indent=2)
        json2_str = json.dumps(data['doc2'], ensure_ascii=False, indent=2)

        print("Enviando prompt de comparación al modelo...", flush=True)
        comparison_result = compare_json_with_llm(json1_str, json2_str)
        print("Respuesta LLM de comparación:", comparison_result, flush=True)

        return jsonify({'success': True, 'comparison': comparison_result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/chat', methods=['POST'])
def chat_endpoint():
    """
    Recibe JSON: { question: string, context?: string }
    Devuelve: { answer: string }
    """

    if request.method == 'OPTIONS':
        return jsonify({}), 200

    data = request.get_json(force=True) or {}
    question = data.get('question', '').strip()
    context = data.get('context', '').strip()
    print("context:", context)

    if not question:
        return jsonify({'error': 'Missing question'}), 400

    try:
        system_msg = (
            "Eres un asistente experto en documentos notariales y liquidaciones de impuestos. "
            "Te daré un JSON con dos documentos y su comparación. Responde preguntas del usuario "
            "sobre coincidencias, diferencias o detalles, usando lenguaje natural y claro.\n\n"
            "Reglas clave:\n"
            "1. Nombres: mismos apellidos → misma persona; ignora orden, “Don/Doña”, mayúsculas, acentos o DNI.\n"
            "2. Direcciones: misma calle+número+puerta → misma dirección; ignora formato, orden o contexto adicional.\n"
            "3. Conceptos: descripciones diferentes pueden equivaler si representan la misma operación.\n"
            "4. Equivalencia ≥70%: considera igual; <70% → explica diferencia.\n"
            "5. No inventes datos: responde solo sobre lo que aparece en el JSON."
        )

        user_msg = f"Contexto:\n{context}\n\nPregunta:\n{question}"

        messages = [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": user_msg}
        ]

        resp = client.chat.completions.create(
            model="meta-llama/Llama-3.1-8B-Instruct",
            messages=messages,
            max_tokens=400,
            temperature=0.2,
        )

        answer = resp.choices[0].message.content
        return jsonify({'answer': answer})
    except Exception as e:
        print("Chat endpoint error:", str(e))
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    app.run(debug=False, host='0.0.0.0', port=5000, processes=1)
