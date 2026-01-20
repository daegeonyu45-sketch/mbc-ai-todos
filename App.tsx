
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient';
import { Todo, AIAnalysisResponse } from './types';
import { getTaskIntelligence, generateTaskFromNaturalLanguage } from './geminiService';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  Sparkles, 
  BrainCircuit, 
  Loader2,
  Calendar,
  Tag,
  AlertCircle,
  Database,
  Copy,
  Check,
  RefreshCw
} from 'lucide-react';

const App: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isTableMissing, setIsTableMissing] = useState(false);
  const [copied, setCopied] = useState(false);

  const sqlSchema = `create table todos (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  is_completed boolean default false,
  category text default '일반',
  priority text default 'medium'
);

-- 실시간 기능 활성화
alter publication supabase_realtime add table todos;`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        if (
          error.code === '42P01' || 
          error.message.includes('schema cache') || 
          error.message.includes('does not exist')
        ) {
          setIsTableMissing(true);
        }
        throw error;
      }
      setTodos(data || []);
      setIsTableMissing(false);
    } catch (err: any) {
      console.error('Error fetching todos:', err);
      setError(err.message || '할 일을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  const addTodo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTodo.trim()) return;

    try {
      setAiLoading(true);
      setError(null);
      let taskData = { title: newTodo, category: '일반', priority: 'medium' };
      
      if (newTodo.length > 5) {
        try {
          const smartTask = await generateTaskFromNaturalLanguage(newTodo);
          taskData = { ...taskData, ...smartTask };
        } catch (aiErr) {
          console.warn('AI 분석 실패, 기본 입력값으로 진행합니다.', aiErr);
        }
      }

      const { data, error } = await supabase
        .from('todos')
        .insert([{ 
          title: taskData.title, 
          is_completed: false, 
          category: taskData.category,
          priority: taskData.priority,
          created_at: new Date().toISOString()
        }])
        .select();

      if (error) throw error;
      if (data) setTodos([data[0], ...todos]);
      setNewTodo('');
    } catch (err: any) {
      console.error('Error adding todo:', err);
      setError('할 일을 추가하지 못했습니다. 테이블이 있는지 확인해주세요.');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleTodo = async (id: string, isCompleted: boolean) => {
    const { error } = await supabase
      .from('todos')
      .update({ is_completed: !isCompleted })
      .eq('id', id);

    if (error) {
      console.error('Error updating todo:', error);
      setError('상태 업데이트 실패');
    } else {
      setTodos(todos.map(t => t.id === id ? { ...t, is_completed: !isCompleted } : t));
    }
  };

  const deleteTodo = async (id: string) => {
    const { error } = await supabase
      .from('todos')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting todo:', error);
      setError('삭제 실패');
    } else {
      setTodos(todos.filter(t => t.id !== id));
    }
  };

  const getInsights = async () => {
    if (todos.length === 0) return;
    setAiLoading(true);
    try {
      const insights = await getTaskIntelligence(todos);
      setAiAnalysis(insights);
    } catch (err) {
      console.error('AI Insight error:', err);
      setError('AI 분석에 실패했습니다.');
    } finally {
      setAiLoading(false);
    }
  };

  const translatePriority = (p: string) => {
    switch(p.toLowerCase()) {
      case 'high': return '높음';
      case 'medium': return '보통';
      case 'low': return '낮음';
      default: return p;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'bg-rose-100 text-rose-700 border-rose-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  if (isTableMissing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-xl w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-10 text-white relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-10">
              <Database className="w-32 h-32" />
            </div>
            <Database className="w-14 h-14 mb-6 relative z-10" />
            <h1 className="text-3xl font-bold relative z-10">데이터베이스 연결</h1>
            <p className="text-indigo-100 mt-2 relative z-10 opacity-90 leading-relaxed">
              "todos" 테이블을 찾을 수 없습니다. Supabase SQL 에디터에서 아래 명령어를 실행하여 테이블을 생성해주세요.
            </p>
          </div>
          <div className="p-10">
            <div className="mb-8">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">1단계: SQL 명령어 실행</h3>
              <p className="text-slate-600 mb-4 text-sm">복사해서 Supabase SQL Editor에 붙여넣으세요:</p>
              <div className="relative group">
                <pre className="bg-slate-900 text-indigo-300 p-6 rounded-2xl overflow-x-auto text-xs font-mono leading-relaxed shadow-inner border border-slate-800">
                  {sqlSchema}
                </pre>
                <button 
                  onClick={copyToClipboard}
                  className="absolute top-4 right-4 p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all flex items-center gap-2 text-xs border border-slate-700 shadow-xl"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {copied ? '복사됨' : '복사'}
                </button>
              </div>
            </div>
            
            <div>
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">2단계: 동기화</h3>
              <button 
                onClick={fetchTodos}
                className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-200 flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                데이터베이스 동기화 및 새로고침
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 selection:bg-indigo-100">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-2xl shadow-lg shadow-indigo-200">
              <CheckCircle2 className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                스마트 태스크 플로우
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                실시간 동기화 중
              </div>
            </div>
          </div>
          <button 
            onClick={getInsights}
            disabled={aiLoading || todos.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-bold transition-all disabled:opacity-50 disabled:bg-slate-200 disabled:text-slate-400 shadow-lg shadow-indigo-100 group"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 group-hover:scale-110 transition-transform" />}
            AI 인사이트
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          <form onSubmit={addTodo} className="relative group">
            <div className="absolute inset-0 bg-indigo-500/10 blur-2xl rounded-[2.5rem] opacity-0 group-focus-within:opacity-100 transition-opacity" />
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="다음 할 일은 무엇인가요? (예: 내일 회의 업무 고우선)"
              className="w-full bg-white border border-slate-200 rounded-[2rem] py-5 pl-14 pr-20 shadow-xl shadow-slate-200/50 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400 text-lg relative z-10"
            />
            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors z-20">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <button 
              type="submit"
              disabled={aiLoading || !newTodo.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all disabled:bg-slate-200 z-20 active:scale-90"
            >
              {aiLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Plus className="w-6 h-6" />}
            </button>
          </form>

          {error && (
            <div className="flex items-center gap-3 p-5 bg-rose-50 border border-rose-100 text-rose-700 rounded-2xl animate-in slide-in-from-top-4">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm font-semibold">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto text-rose-400 hover:text-rose-600 text-xs font-bold uppercase">닫기</button>
            </div>
          )}

          <div className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 text-slate-400 space-y-4">
                <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                <p className="font-medium">서버 연결 중...</p>
              </div>
            ) : todos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 bg-white border-2 border-dashed border-slate-200 rounded-[2.5rem] text-slate-400">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-10 h-10 opacity-20" />
                </div>
                <p className="text-xl font-bold text-slate-600">할 일을 추가해보세요</p>
                <p className="text-sm mt-1">오늘의 목표를 하나씩 달성해보세요.</p>
              </div>
            ) : (
              <div className="grid gap-3 animate-in fade-in duration-700">
                {todos.map((todo) => (
                  <div 
                    key={todo.id}
                    className={`group bg-white border border-slate-200 rounded-3xl p-5 flex items-center justify-between transition-all hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-0.5 ${todo.is_completed ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-5 flex-1 min-w-0">
                      <button 
                        onClick={() => toggleTodo(todo.id, todo.is_completed)}
                        className="flex-shrink-0 focus:outline-none"
                      >
                        {todo.is_completed ? (
                          <div className="w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-indigo-200">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-7 h-7 border-2 border-slate-200 rounded-full hover:border-indigo-400 transition-colors" />
                        )}
                      </button>
                      <div className="flex flex-col min-w-0">
                        <span className={`font-semibold text-lg truncate ${todo.is_completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                          {todo.title}
                        </span>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className={`text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-lg border shadow-sm ${getPriorityColor(todo.priority)}`}>
                            {translatePriority(todo.priority)}
                          </span>
                          <span className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold px-3 py-1 rounded-lg bg-slate-50 border border-slate-100 uppercase tracking-widest">
                            <Tag className="w-3 h-3" />
                            {todo.category}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => deleteTodo(todo.id)}
                      className="ml-4 p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100 active:scale-90"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm relative overflow-hidden group">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 relative z-10">
              <div className="p-2 bg-violet-100 rounded-xl">
                <BrainCircuit className="w-5 h-5 text-violet-600" />
              </div>
              AI 분석
            </h2>

            {!aiAnalysis && !aiLoading ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm font-medium text-slate-500 px-4">
                  할 일을 추가하고 상단의 AI 인사이트 버튼을 눌러보세요.
                </p>
              </div>
            ) : aiLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">분석 중...</p>
              </div>
            ) : aiAnalysis ? (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10">
                <section>
                  <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-3">업무량 요약</h3>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    "{aiAnalysis.summary}"
                  </p>
                </section>

                {aiAnalysis.suggestions.length > 0 && (
                  <section>
                    <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-4">추천 할 일</h3>
                    <div className="space-y-2.5">
                      {aiAnalysis.suggestions.map((suggestion, i) => (
                        <div key={i} className="group/item flex items-start gap-3 text-sm text-slate-700 bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100/50 hover:bg-indigo-50 transition-colors">
                          <Plus className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                          <span className="font-medium">{suggestion}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section>
                  <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-3">전략 가이드</h3>
                  <div className="text-xs text-slate-600 leading-relaxed bg-violet-50/50 p-4 rounded-2xl border border-violet-100">
                    {aiAnalysis.optimizationTips}
                  </div>
                </section>
              </div>
            ) : null}
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-300 overflow-hidden relative">
            <h2 className="font-bold text-lg mb-6 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-indigo-200" />
              진행 상태
            </h2>
            <div className="space-y-6 relative z-10">
              <div>
                <div className="flex justify-between items-end mb-3">
                  <span className="text-indigo-100 text-xs font-bold uppercase tracking-widest">완료율</span>
                  <span className="text-white font-black text-2xl">
                    {todos.length > 0 ? Math.round((todos.filter(t => t.is_completed).length / todos.length) * 100) : 0}%
                  </span>
                </div>
                <div className="h-3 bg-indigo-900/30 rounded-full overflow-hidden border border-white/10">
                  <div 
                    className="h-full bg-white transition-all duration-1000 ease-out"
                    style={{ width: `${todos.length > 0 ? (todos.filter(t => t.is_completed).length / todos.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <p className="text-xs text-indigo-100/90 leading-relaxed font-medium">
                {todos.filter(t => !t.is_completed).length === 0 && todos.length > 0 
                  ? "모든 목표를 달성했습니다! 완벽해요." 
                  : `현재 ${todos.filter(t => !t.is_completed).length}개의 할 일이 남아있습니다.`
                }
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
