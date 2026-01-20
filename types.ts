
export interface Todo {
  id: string;
  title: string;
  description?: string;
  is_completed: boolean;
  category: string;
  created_at: string;
  priority: 'low' | 'medium' | 'high';
}

export type TodoPriority = 'low' | 'medium' | 'high';

export interface AIAnalysisResponse {
  suggestions: string[];
  summary: string;
  optimizationTips: string;
}
