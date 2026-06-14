import { useState, useEffect, useCallback } from 'react';
import { Todo } from '../types/todo';
import { fetchTodos, deleteTodo, getSpreadsheetId } from '../services/googleSheets';
import { isAfter, parseISO, isToday, isBefore } from 'date-fns';
import { Plus, Pencil, Trash2, AlertCircle, CheckCircle2, Calendar } from 'lucide-react';
import TodoFormModal from '../components/TodoFormModal';

interface TodoListPageProps {
  accessToken: string;
}

export default function TodoListPage({ accessToken }: TodoListPageProps) {
  // Todoリストの状態管理
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // モーダルの状態
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);

  // ToDoデータを読み込む関数
  const loadTodos = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const spreadsheetId = getSpreadsheetId();
      if (!spreadsheetId) {
        setError('スプレッドシートIDが設定されていません。.envファイルを確認してください。');
        setIsLoading(false);
        return;
      }

      const fetchedTodos = await fetchTodos(accessToken, spreadsheetId);

      // ヘッダー行と空行を除外して、有効なタスクのみ表示
      const validTodos = fetchedTodos.filter((todo) => todo.title && todo.title.trim() !== '');
      setTodos(validTodos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  // 初回読み込み
  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  // Todoを削除する関数
  const handleDelete = async (todo: Todo) => {
    if (!confirm(`「${todo.title}」を削除しますか？`)) return;

    try {
      const spreadsheetId = getSpreadsheetId();
      await deleteTodo(accessToken, spreadsheetId, todo.id);
      // 削除後、リストを再読み込み
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
    }
  };

  // 新規作成ボタンをクリック
  const handleCreate = () => {
    setEditingTodo(null);
    setIsModalOpen(true);
  };

  // 編集ボタンをクリック
  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setIsModalOpen(true);
  };

  // モーダルを閉じる
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTodo(null);
  };

  // 保存成功時の処理
  const handleSaveSuccess = () => {
    handleCloseModal();
    loadTodos();
  };

  // 期限の状態を取得
  const getDueDateStatus = (dueDate: string): 'overdue' | 'today' | 'upcoming' | 'none' => {
    if (!dueDate) return 'none';

    try {
      const date = parseISO(dueDate);
      if (isBefore(date, new Date()) && !isToday(date)) return 'overdue';
      if (isToday(date)) return 'today';
      return 'upcoming';
    } catch {
      return 'none';
    }
  };

  // タスクを期日の近い順に並べる（期限切れ → 今日 → 今後 → 期限なし）
  const sortedTodos = [...todos].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;

    const dateA = parseISO(a.dueDate);
    const dateB = parseISO(b.dueDate);

    return dateA.getTime() - dateB.getTime();
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">ToDoリスト</h1>
            <button
              onClick={handleCreate}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              新規追加
            </button>
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* エラーメッセージ */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* 読み込み中 */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-500">読み込み中...</p>
          </div>
        )}

        {/* データがない場合 */}
        {!isLoading && todos.length === 0 && !error && (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <CheckCircle2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">まだタスクがありません</p>
            <button onClick={handleCreate} className="text-blue-600 hover:underline">
              最初のタスクを追加する
            </button>
          </div>
        )}

        {/* Todoリスト */}
        {!isLoading && sortedTodos.length > 0 && (
          <div className="space-y-3">
            {sortedTodos.map((todo) => {
              const dueDateStatus = getDueDateStatus(todo.dueDate);

              // 背景色を状態に応じて決定
              let cardClass = 'bg-white border-gray-200';
              let dueDateClass = 'text-gray-500';

              if (dueDateStatus === 'overdue') {
                cardClass = 'bg-red-50 border-red-200';
                dueDateClass = 'text-red-600 font-medium';
              } else if (dueDateStatus === 'today') {
                cardClass = 'bg-yellow-50 border-yellow-200';
                dueDateClass = 'text-yellow-700 font-medium';
              }

              return (
                <div key={todo.id} className={`rounded-lg border p-4 ${cardClass}`}>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                      {/* タイトル */}
                      <h3 className={`text-lg font-semibold text-gray-800 ${todo.completed ? 'line-through text-gray-400' : ''}`}>
                        {todo.title || '（タイトルなし）'}
                      </h3>

                      {/* 内容 */}
                      {todo.content && (
                        <p className={`text-gray-600 mt-1 text-sm ${todo.completed ? 'line-through text-gray-400' : ''}`}>
                          {todo.content}
                        </p>
                      )}

                      {/* 期日 */}
                      {todo.dueDate && (
                        <div className={`flex items-center gap-1 mt-2 text-sm ${dueDateClass}`}>
                          <Calendar className="w-4 h-4" />
                          <span>
                            {dueDateStatus === 'overdue' && '期限切れ: '}
                            {dueDateStatus === 'today' && '今日が期限: '}
                            {dueDateStatus === 'upcoming' && '期限: '}
                            {todo.dueDate}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 操作ボタン */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(todo)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="編集"
                      >
                        <Pencil className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(todo)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="削除"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 新規作成・編集モーダル */}
      <TodoFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveSuccess}
        accessToken={accessToken}
        editingTodo={editingTodo}
      />
    </div>
  );
}
