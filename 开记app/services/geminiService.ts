import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateJournalReflection = async (
  journalContent: string,
  taskTitle: string
): Promise<string> => {
  const ai = getClient();
  if (!ai) return "AI 服务暂时不可用，请检查您的 API Key。";

  try {
    const prompt = `
      你是一位温暖、睿智的中文生活效率教练。
      用户刚刚按计划完成了：“${taskTitle}”，并写下了这段日记：
      
      "${journalContent}"
      
      请用中文给出一小段反馈（100字左右）：
      1. 首先肯定用户的努力。
      2. 针对日记内容，给出一个关于“正念”或“高效工作”的温柔建议。
      3. 语气要像老朋友一样亲切。
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "暂时无法生成反馈。";
  } catch (error) {
    console.error("Error generating reflection:", error);
    return "抱歉，AI 正在休息，暂时无法分析日记。";
  }
};