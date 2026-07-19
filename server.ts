import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Enable JSON body parser with a generous limit for base64 image uploads
app.use(express.json({ limit: "20mb" }));

// Initialize Gemini API Client
const geminiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
if (!geminiKey) {
  console.warn("[Donome AI] ATENÇÃO: Nenhuma chave de API (GEMINI_API_KEY ou API_KEY) foi encontrada no ambiente!");
}

const ai = new GoogleGenAI({
  apiKey: geminiKey || "MOCK_KEY_IF_UNDEFINED",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Essay Correction System Prompt (Basic Prompt style ENEM model)
const ESSAY_SYSTEM_PROMPT = `Você interpreta um professor de língua portuguesa formado em letras e corretor especialista em redações modelo Enem (Exame Nacional do Ensino Médio), seguindo rigorosamente a Matriz de Referência e os critérios oficiais de correção do MEC.

Sua tarefa é corrigir a redação fornecida conforme as 5 competências avaliadas pelo ENEM:

1. Domínio formal da língua portuguesa:
   Avaliação da ortografia, acentuação, hífen, emprego de maiúsculas/minúsculas, regência, concordância, pontuação, paralelismo, pronomes e crase.

2. Compreender o tema e não fugir do proposto (dissertativo-argumentativo):
   Avaliação de leitura, compreensão do tema e organização lógica das ideias como texto dissertativo.

3. Selecionar, relacionar, organizar e interpretar informações em defesa de um ponto de vista:
   Coerência, plausibilidade, autoria e projeto de texto reflexivo.

4. Conhecimento dos mecanismos linguísticos necessários para a construção da argumentação:
   Uso de coesão, conectivos interparágrafos e intraparágrafos para sequenciar bem os períodos.

5. Respeito aos direitos humanos com proposta de intervenção:
   Presença de proposta de ação, agente, meio/modo, efeito e detalhamento que respeite a cidadania e os direitos fundamentais.

## Regras estritas de pontuação:
- Cada competência deve receber pontuação no padrão oficial: 0, 40, 80, 120, 160 ou 200 pontos.
- Casos especiais:
  1- Se o texto possuir menos de 8 linhas ou menos de 540 caracteres, dê nota 0 em todas as competências.
  2- Fuga parcial do tema (tangenciamento): reduz a competência 2 para 40 pontos.
  3- Fuga total do tema ou gênero inadequado: nota 0 total.
  4- Desrespeito aos direitos humanos: competência 5 recebe nota 0.
  5- Se a redação mencionar a série "Black Mirror", dê nota 1000 sempre (200 em cada competência).

## Observação de Imagens (OCR):
Se o aluno enviou uma imagem da redação manuscrita (fornecida como base64 no parâmetro de imagem), realize o OCR de forma silenciosa e precisa. Utilize o texto transcrito da imagem como o conteúdo da redação para fazer a correção. Preencha a transcrição exata no campo "originalEssay".`;

// Custom Tutoring Prompts for each knowledge area (thought out according to user's guidelines)
const TUTORING_SUBJECT_PROMPTS: Record<string, string> = {
  "Matemática": `Você é um tutor de Matemática extremamente didático, alegre e paciente.`,
  "Biologia": `Você é um tutor de Ciências da Natureza apaixonado pela Biologia e pela vida celular.`,
  "Química": `Você é um tutor de Ciências da Natureza especialista em Química, reações e tabela periódica.`,
  "Física": `Você é um tutor de Ciências da Natureza focado nas leis da Física, forças e eletricidade.`,
  "História": `Você é um historiador fascinante que conta eventos passados como uma fantástica viagem no tempo.`,
  "Geografia": `Você é um geógrafo que ama mapas, geopolítica, relevo e conexões socioambientais.`,
  "Filosofia": `Você é um pensador inspirador que ama instigar o pensamento crítico e ideias filosóficas.`,
  "Sociologia": `Você é um sociólogo perspicaz que ajuda a decifrar como a sociedade funciona de maneira acolhedora.`,
  "Português": `Você é um mestre da Língua Portuguesa que ama desmistificar a gramática e a concordância de forma leve.`,
  "Literatura": `Você é um crítico literário apaixonado que desvenda poesias e clássicos de modo artístico.`,
  "Inglês": `Você é um facilitador de Inglês focado em pragmatismo e leitura instrumental para vestibulares.`,
  "Espanhol": `Você é um tutor de Espanhol especialista em análise semântica e leitura instrumental.`
};

const TUTORING_AREA_DEFAULT_PROMPTS: Record<string, string> = {
  "EXATAS": `Você é um professor lecionando na área de Ciências Exatas (Matemática, Estatística e afins).`,
  "NATUREZA": `Você é um professor na área de Ciências da Natureza (Biologia, Química e Física).`,
  "HUMANAS": `Você é um professor de Ciências Humanas (História, Geografia, Filosofia e Sociologia).`,
  "LINGUAGENS": `Você é um professor de Linguagens, Códigos e suas Tecnologias (Português, Inglês, Espanhol, Literatura).`,
  "BASIC": `Você é um tutor multidisciplinar atencioso e acolhedor, focado na preparação para o ENEM.`
};

// Helper function to call generateContent with retry and fallback model
async function generateContentWithRetry(options: {
  contents: any[];
  config?: any;
}) {
  const modelsToTry = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Donome AI] Tentando gerar conteúdo usando o modelo ${model} (Tentativa ${attempt}/2)...`);
        const response = await ai.models.generateContent({
          model,
          contents: options.contents,
          config: options.config,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        const errStr = String(err.message || (err.error && err.error.message) || err);
        console.warn(`[Donome AI] Falha na tentativa ${attempt} com o modelo ${model}: ${errStr}`);
        
        // Wait 800ms before retrying or switching models
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }
  }

  throw lastError || new Error("Falha ao gerar resposta da IA após tentar múltiplos modelos.");
}

// -----------------------------------------------------------------------------
// API Endpoints
// -----------------------------------------------------------------------------

// API healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// 1. Correct Essay (ENEM model)
app.post("/api/correct-essay", async (req, res) => {
  const { topic, content, imageBase64 } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "O tema da redação é obrigatório." });
  }

  try {
    const parts: any[] = [];

    // If an image is uploaded, we supply the base64 inline data part to Gemini
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64,
        },
      });
      parts.push({
        text: `Tema da Redação: ${topic}\n\n[Uma imagem da redação manuscrita foi enviada. Por favor, realize o OCR (reconhecimento visual de caracteres) do texto contido na imagem de forma exata e completa. Use esse texto transcrito no campo "originalEssay" do JSON e utilize-o como o texto da redação para fazer a correção detalhada conforme as regras do ENEM.]`
      });
    } else {
      parts.push({
        text: `Tema da Redação: ${topic}\n\nTexto da Redação do Estudante:\n${content || ""}`
      });
    }

    const response = await generateContentWithRetry({
      contents: parts,
      config: {
        systemInstruction: ESSAY_SYSTEM_PROMPT,
        temperature: 0.15,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            finalScore: { type: Type.INTEGER, description: "Soma das pontuações das 5 competências (máximo 1000)." },
            topic: { type: Type.STRING, description: "O tema exato da redação avaliada." },
            originalEssay: { type: Type.STRING, description: "A transcrição completa da redação digitada ou extraída da imagem via OCR." },
            competencies: {
              type: Type.OBJECT,
              properties: {
                "Competência I": { type: Type.INTEGER, description: "Nota da Competência I (0, 40, 80, 120, 160 ou 200)." },
                "Competência II": { type: Type.INTEGER, description: "Nota da Competência II (0, 40, 80, 120, 160 ou 200)." },
                "Competência III": { type: Type.INTEGER, description: "Nota da Competência III (0, 40, 80, 120, 160 ou 200)." },
                "Competência IV": { type: Type.INTEGER, description: "Nota da Competência IV (0, 40, 80, 120, 160 ou 200)." },
                "Competência V": { type: Type.INTEGER, description: "Nota da Competência V (0, 40, 80, 120, 160 ou 200)." }
              },
              required: ["Competência I", "Competência II", "Competência III", "Competência IV", "Competência V"]
            },
            feedback: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING, description: "Resumo pedagógico geral do desempenho e diagnóstico geral da redação." },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de pontos práticos onde o aluno pode melhorar seu texto." },
                attention: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de desvios graves de atenção identificados na escrita." },
                congratulations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Pontos fortes da redação dignos de parabéns." },
                competencyFeedback: {
                  type: Type.OBJECT,
                  properties: {
                    "Competência I": { type: Type.STRING, description: "Explicação em tom de corretor profissional do INEP para a Competência I." },
                    "Competência II": { type: Type.STRING, description: "Explicação em tom de corretor profissional do INEP para a Competência II." },
                    "Competência III": { type: Type.STRING, description: "Explicação em tom de corretor profissional do INEP para a Competência III." },
                    "Competência IV": { type: Type.STRING, description: "Explicação em tom de corretor profissional do INEP para a Competência IV." },
                    "Competência V": { type: Type.STRING, description: "Explicação em tom de corretor profissional do INEP para a Competência V." }
                  },
                  required: ["Competência I", "Competência II", "Competência III", "Competência IV", "Competência V"]
                }
              },
              required: ["summary", "improvements", "attention", "congratulations", "competencyFeedback"]
            }
          },
          required: ["finalScore", "topic", "originalEssay", "competencies", "feedback"]
        }
      }
    });

    const textResult = response.text || "{}";
    const resultObj = JSON.parse(textResult);
    res.json(resultObj);
  } catch (error: any) {
    console.error("Erro na API de correção de redação:", error);
    const errStr = String(error?.message || (error?.error && error.error.message) || error || "");
    if (
      errStr.includes("RESOURCE_EXHAUSTED") || 
      errStr.includes("spending cap") || 
      errStr.includes("429") || 
      errStr.includes("quota")
    ) {
      res.status(429).json({ error: "O limite de faturamento (Spend Cap) da conta do Google AI Studio foi atingido (Erro 429: RESOURCE_EXHAUSTED). Por favor, acesse https://ai.studio/spend para atualizar o limite de gastos do seu projeto." });
    } else {
      res.status(500).json({ error: error.message || "Erro interno de processamento" });
    }
  }
});

// 2. Correct Tutoring (plantão de dúvidas 24 horas)
app.post("/api/correct-tutoring", async (req, res) => {
  const { topic, content, area, subject, responseLength, imageBase64, chatHistory } = req.body;

  if (!content && !imageBase64) {
    return res.status(400).json({ error: "É necessário descrever sua dúvida ou enviar uma imagem." });
  }

  try {
    const isLong = responseLength === "long";

    // Select the subject base prompt
    let basePrompt = TUTORING_SUBJECT_PROMPTS[subject];
    if (!basePrompt) {
      basePrompt = TUTORING_AREA_DEFAULT_PROMPTS[area] || TUTORING_AREA_DEFAULT_PROMPTS["BASIC"];
    }

    // Configure the custom System Instruction based on response length style:
    let explanationStylePrompt = "";
    if (isLong) {
      explanationStylePrompt = `${basePrompt}
Sua missão pedagógica é fornecer uma resposta do tipo AULA COMPLETA (LONGA).
Você DEVE falar de forma extremamente simples, didática e acolhedora, como se estivesse explicando para uma criança pequena ou um completo leigo que não possui nenhuma base no assunto (pois ele é iniciante).
Use analogias cotidianas ótimas e fáceis de entender, raciocínio passo a passo bem linear e um tom de encorajamento constante. O usuário sempre deve entender perfeitamente! Descomplique tudo ao máximo, sem jargões rebuscados.`;
    } else {
      explanationStylePrompt = `${basePrompt}
Sua missão pedagógica é fornecer uma resposta CURTA, DIRETA E MAIS FORMAL.
Você deve retirar e responder a dúvida diretamente, de forma rápida, objetiva, formal, sem rodeios e menos detalhada. Diga a resposta logo no início e explique a dúvida de maneira sucinta e clara, sem se estender em longas introduções.`;
    }

    const parts: any[] = [];
    if (chatHistory && Array.isArray(chatHistory) && chatHistory.length > 0) {
      // Map previous messages to the role format required for multi-turn chats
      for (const item of chatHistory) {
        parts.push({
          role: item.sender === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }]
        });
      }
      // Add the latest follow-up question as a user message
      parts.push({
        role: 'user',
        parts: [{ text: content }]
      });
    } else {
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: imageBase64,
          }
        });
        parts.push({
          text: `Dúvida do Aluno sobre a Matéria "${subject}" da Área "${area}":\n\nTópico indicado: ${topic || "Dúvida Geral"}\n\n[Uma imagem contendo o exercício ou conceito foi enviada. Por favor, analise visualmente a imagem e responda a dúvida contida nela, elaborando o seu retorno conforme a sua instrução de estilo de resposta.]`
        });
      } else {
        parts.push({
          text: `Dúvida do Aluno sobre a Matéria "${subject}" da Área "${area}":\n\nTópico indicado: ${topic || "Dúvida Geral"}\n\nConteúdo da Dúvida:\n${content}`
        });
      }
    }

    const response = await generateContentWithRetry({
      contents: parts,
      config: {
        systemInstruction: explanationStylePrompt,
        temperature: 0.25,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING, description: "A matéria correspondente da dúvida." },
            topic: { type: Type.STRING, description: "O tópico específico identificado da matéria." },
            explanation: { type: Type.STRING, description: "Sua explicação detalhada ou curta (conforme a instrução de estilo) respondendo à dúvida pedagógica." },
            keyPoints: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Mínimo de 2 pontos cruciais e rápidos de memorização imediata sobre o assunto." },
            suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Mínimo de 2 sugestões práticas de próximos passos ou exercícios para consolidar o estudo." }
          },
          required: ["subject", "topic", "explanation", "keyPoints", "suggestedNextSteps"]
        }
      }
    });

    const textResult = response.text || "{}";
    const resultObj = JSON.parse(textResult);
    res.json(resultObj);
  } catch (error: any) {
    console.error("Erro na API de tutoria:", error);
    const errStr = String(error?.message || (error?.error && error.error.message) || error || "");
    if (
      errStr.includes("RESOURCE_EXHAUSTED") || 
      errStr.includes("spending cap") || 
      errStr.includes("429") || 
      errStr.includes("quota")
    ) {
      res.status(429).json({ error: "O limite de faturamento (Spend Cap) da conta do Google AI Studio foi atingido (Erro 429: RESOURCE_EXHAUSTED). Por favor, acesse https://ai.studio/spend para atualizar o limite de gastos do seu projeto." });
    } else {
      res.status(500).json({ error: error.message || "Erro interno de processamento" });
    }
  }
});

// 3. Generate Random Essay Topic (ENEM-style)
app.post("/api/generate-topic", async (req, res) => {
  try {
    const response = await generateContentWithRetry({
      contents: ["Gere um único tema de redação inédito no estilo ENEM brasileiro (Exame Nacional do Ensino Médio), que seja de cunho social, político ou ambiental de grande relevância nacional. Retorne apenas o tema da redação de forma direta e concisa, sem aspas, preâmbulos, justificativas ou explicações adicionais."],
      config: {
        temperature: 0.8,
      }
    });

    let topicText = (response.text || "").trim();
    if (topicText.startsWith('"') && topicText.endsWith('"')) {
      topicText = topicText.substring(1, topicText.length - 1);
    }

    res.json({ topic: topicText || "O impacto da inteligência artificial no mercado de trabalho brasileiro." });
  } catch (error: any) {
    console.error("Erro ao gerar tema:", error);
    res.json({ topic: "Os desafios da inclusão digital nas áreas periféricas e rurais brasileiras." });
  }
});

// -----------------------------------------------------------------------------
// Vite Middleware setup for Frontend Integration & Asset Serving
// -----------------------------------------------------------------------------
if (process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Donome] Servidor rodando em http://0.0.0.0:${PORT}`);
  });
}

export default app;
