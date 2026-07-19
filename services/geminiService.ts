import { EssaySubmission, EssayCorrection, TutoringResponse } from "../types";

export const correctEssayWithGemini = async (submission: EssaySubmission): Promise<EssayCorrection> => {
  console.log("Iniciando correção de redação via servidor Gemini...", submission.topic);
  
  let imageBase64: string | undefined;

  if (submission.file) {
    imageBase64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.readAsDataURL(submission.file!);
    });
  }

  try {
    const response = await fetch("/api/correct-essay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        topic: submission.topic,
        content: submission.content,
        imageBase64
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMsg = errorText;
      try {
        const parsed = JSON.parse(errorText);
        errorMsg = parsed.error || errorText;
      } catch (e) {}
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    console.error("Falha ao corrigir redação com Gemini:", error);
    throw error;
  }
};

export const correctTutoringWithGemini = async (submission: EssaySubmission, area: string, subject: string): Promise<TutoringResponse> => {
  console.log(`Iniciando tutoria via servidor Gemini para Área: ${area}, Matéria: ${subject}...`);
  
  let imageBase64: string | undefined;

  if (submission.file) {
    imageBase64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.readAsDataURL(submission.file!);
    });
  }

  try {
    const response = await fetch("/api/correct-tutoring", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        topic: submission.topic,
        content: submission.content,
        area,
        subject,
        responseLength: submission.responseLength,
        imageBase64
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMsg = errorText;
      try {
        const parsed = JSON.parse(errorText);
        errorMsg = parsed.error || errorText;
      } catch (e) {}
      throw new Error(errorMsg);
    }

    const result = await response.json();

    return {
      subject: result.subject || subject,
      topic: result.topic || "Dúvida do Aluno",
      explanation: result.explanation || "Não foi possível carregar a explicação.",
      keyPoints: Array.isArray(result.keyPoints) ? result.keyPoints : [],
      suggestedNextSteps: Array.isArray(result.suggestedNextSteps) ? result.suggestedNextSteps : [],
      responseLength: submission.responseLength
    } as TutoringResponse;

  } catch (error) {
    console.error("Falha ao obter tutoria com Gemini:", error);
    throw error;
  }
};

export const generateEssayTopic = async (): Promise<string> => {
  console.log("Iniciando geração de tema de redação via servidor Gemini...");
  try {
    const response = await fetch("/api/generate-topic", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Servidor generate topic error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return data.topic || "O impacto da inteligência artificial no mercado de trabalho brasileiro.";
  } catch (error) {
    console.error("Falha ao gerar tema com Gemini:", error);
    return "O impacto da inteligência artificial no mercado de trabalho brasileiro.";
  }
};
