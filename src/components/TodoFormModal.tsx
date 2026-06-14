import { useState, useEffect } from 'react';
import { Todo } from '../types/todo';
import { addTodo, updateTodo, getSpreadsheetId } from '../services/googleSheets';
import { X, AlertCircle } from 'lucide-react';

interface TodoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  accessToken: string;
  editingTodo: Todo | null;
}

export default function TodoFormModal({
  isOpen,
  onClose,
  onSave,
  accessToken,
  editingTodo,
}: TodoFormModalProps) {
  // フォームの状態管理
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [completed, setCompleted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 編集モードの場合、フォームに既存データをセット
  useEffect(() => {
    if (editingTodo) {
      setTitle(editingTodo.title);
      setContent(editingTodo.content);
      setDueDate(editingTodo.dueDate);
      setCompleted(editingTodo.completed);
    } else {
      // 新規作成の場合、フォームをクリア
      setTitle('');
      setContent('');
      setDueDate('');
      setCompleted(false);
    }
    setError(null);
  }, [editingTodo, isOpen]);

  // モーダルを閉じたときにフォームをリセット
  useEffect(() => {
    if (!isOpen) {
      setTitle('');
      setContent('');
      setDueDate('');
      setCompleted(false);
      setError(null);
    }
  }, [isOpen]);

  // 保存処理
  const handleSave = async () => {
    // 入力値のバリデーション
    if (!title.trim()) {
      setError('タイトルを入力してください');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const spreadsheetId = getSpreadsheetId();

      if (editingTodo) {
        // 更新処理
        const updatedTodo: Todo = {
          ...editingTodo,
          title: title.trim(),
          content: content.trim(),
          dueDate,
          completed,
        };
        console.log('Updating Todo:', updatedTodo);
        await updateTodo(accessToken, spreadsheetId, updatedTodo);
      } else {
        // 新規作成
        console.log('Creating new Todo:', { title, content, dueDate, completed });
        await addTodo(accessToken, spreadsheetId, {
          title: title.trim(),
          content: content.trim(),
          dueDate,
          completed,
        });
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存に失敗しました');
    } finally {
      setIsSaving(false);
    }
  };

  // モーダルが開いていない場合は何も表示しない
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
        {/* ヘッダー */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">
            {editingTodo ? 'タスクを編集' : '新しいタスク'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* フォーム */}
        <div className="px-6 py-4 space-y-4">
          {/* エラーメッセージ */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* タイトル */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              タイトル <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="やることを入力"
              disabled={isSaving}
            />
          </div>

          {/* 内容 */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
              内容
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              placeholder="詳細な内容があれば入力"
              rows={3}
              disabled={isSaving}
            />
          </div>

          {/* 期日 */}
          <div>
            <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700 mb-1">
              期日
            </label>
            <input
              type="date"
              id="dueDate"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              disabled={isSaving}
            />
          </div>

          {/* 完了フラグ（編集時のみ表示） */}
          {editingTodo && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="completed"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                disabled={isSaving}
              />
              <label htmlFor="completed" className="text-sm text-gray-700">
                完了済み
              </label>
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isSaving}
          >
            キャンセル
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
            disabled={isSaving}
          >
            {isSaving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}
