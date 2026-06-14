import { useGoogleAuth } from './hooks/useGoogleAuth';
import TodoListPage from './pages/TodoListPage';
import { GoogleLogo } from './components/GoogleLogo';

function App() {
  // Google認証フックを使用
  const { isLoggedIn, accessToken, isLoading, error, login, logout } = useGoogleAuth();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* ログイン画面 */}
      {!isLoggedIn && (
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
            <h1 className="text-2xl font-bold text-gray-800 mb-2">ToDoアプリ</h1>
            <p className="text-gray-500 mb-6">Google スプレッドシートと連携</p>

            {/* エラーメッセージ */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-left">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Google ログインボタン */}
            <button
              onClick={login}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-200 text-gray-700 font-medium py-3 px-6 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <GoogleLogo className="w-5 h-5" />
              {isLoading ? '読み込み中...' : 'Google でログイン'}
            </button>

            {/* 設定ガイド */}
            <div className="mt-8 text-left">
              <p className="text-sm text-gray-500 mb-2">設定方法：</p>
              <ol className="text-sm text-gray-500 list-decimal list-inside space-y-1">
                <li>.env に Google Cloud の認証情報を設定</li>
                <li>VITE_GOOGLE_CLIENT_ID</li>
                <li>VITE_GOOGLE_SPREADSHEET_ID</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* ログイン後：一覧画面 */}
      {isLoggedIn && accessToken && (
        <div>
          {/* ログアウトボタン（ヘッダー右上に配置） */}
          <div className="fixed top-4 right-4 z-40">
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-gray-700 bg-white px-3 py-1.5 rounded-lg shadow"
            >
              ログアウト
            </button>
          </div>

          <TodoListPage accessToken={accessToken} />
        </div>
      )}

      {/* ローディング画面 */}
      {isLoading && !isLoggedIn && (
        <div className="fixed inset-0 bg-white/80 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-500">認証処理中...</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
