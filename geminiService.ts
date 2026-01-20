
import { GoogleGenAI, Type } from "@google/genai";
import { Todo } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getTaskIntelligence = async (todos: Todo[]): Promise<any> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `다음 할 일 목록을 분석하고 생산성 향상을 위한 인사이트를 한국어로 제공해줘: ${JSON.stringify(todos)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "현재 목록을 바탕으로 추가하면 좋을 새로운 할 일들"
          },
          summary: {
            type: Type.STRING,
            description: "현재 업무량과 상태에 대한 짧은 한국어 요약"
          },
          optimizationTips: {
            type: Type.STRING,
            description: "더 효율적으로 일하기 위한 한국어 조언"
          }
        },
        required: ["suggestions", "summary", "optimizationTips"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

export const generateTaskFromNaturalLanguage = async (input: string): Promise<{ title: string; category: string; priority: string }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `다음 문장을 분석해서 할 일 객체로 변환해줘 (모든 텍스트는 한국어로): "${input}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "정리된 할 일 제목" },
          category: { type: Type.STRING, description: "카테고리 (예: 업무, 개인, 쇼핑 등)" },
          priority: { type: Type.STRING, description: "우선순위: low, medium, high 중 하나" }
        },
        required: ["title", "category", "priority"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};
