import { useState, useEffect, useCallback } from 'react';
import { GOOGLE_CONFIG } from '../types/todo';

// Google API の型定義（window オブジェクトに追加される）
declare global {
  interface Window {
    google: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (options?: { prompt?: string }) => void };
        };
      };
    };
    gapi: {
      load: (api: string, callback: () => void) => void;
      client: {
        sheets: {
          spreadsheets: {
            values: {
              get: (params: { spreadsheetId: string; range: string }) => Promise<{ result: { values: string[][] } }>;
              append: (params: { spreadsheetId: string; range: string; valueInputOption: string; insertDataOption: string; resource: { values: string[][] } }) => Promise<{ result: { updates: { updatedRange: string } } }>;
              update: (params: { spreadsheetId: string; range: string; valueInputOption: string; resource: { values: string[][] } }) => Promise<{ result: { updatedRange: string } }>;
              clear: (params: { spreadsheetId: string; range: string }) => Promise<void>;
            };
          };
        };
      };
    };
  }
}

interface AuthState {
  isLoggedIn: boolean;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
}

// Google OAuth認証を管理するカスタムフック
export function useGoogleAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    isLoggedIn: false,
    accessToken: null,
    isLoading: false,
    error: null,
  });

  // アクセストークンの有効性をチェック
  const validateToken = useCallback(async (token: string): Promise<boolean> => {
    try {
      // トークンの有効性をAPIで検証
      const response = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token}`);
      return response.ok;
    } catch {
      return false;
    }
  }, []);

  // ページ読み込み時に保存されたトークンを復元
  useEffect(() => {
    const savedToken = sessionStorage.getItem('google_access_token');
    if (savedToken) {
      validateToken(savedToken).then((isValid) => {
        if (isValid) {
          setAuthState({
            isLoggedIn: true,
            accessToken: savedToken,
            isLoading: false,
            error: null,
          });
        } else {
          // トークンが無効な場合は削除
          sessionStorage.removeItem('google_access_token');
        }
      });
    }
  }, [validateToken]);

  // Google ログイン処理
  const login = useCallback(async () => {
    // 設定値のチェック
    if (!GOOGLE_CONFIG.CLIENT_ID) {
      setAuthState((prev) => ({
        ...prev,
        error: 'Google Client ID が設定されていません。.envファイルを確認してください。',
      }));
      return;
    }

    setAuthState((prev) => ({ ...prev, isLoading: true, error: null }));

    // Google Identity Services が読み込まれるまで待機
    const waitForGoogle = (): Promise<void> => {
      return new Promise((resolve) => {
        const checkGoogle = () => {
          if (window.google?.accounts?.oauth2) {
            resolve();
          } else {
            setTimeout(checkGoogle, 100);
          }
        };
        checkGoogle();
      });
    };

    try {
      await waitForGoogle();

      // タイムアウト：30秒経っても応答がない場合はローディングを解除
      const timeoutId = setTimeout(() => {
        setAuthState((prev) => {
          if (prev.isLoading) {
            return {
              ...prev,
              isLoading: false,
              error: 'タイムアウト: 認証に時間がかかりすぎました。再度お試しください。',
            };
          }
          return prev;
        });
      }, 30000);

      // トークンクライアントを初期化
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CONFIG.CLIENT_ID,
        scope: GOOGLE_CONFIG.SCOPES.join(' '),
        callback: (response) => {
          // どのケースでも必ずタイムアウトをキャンセル
          clearTimeout(timeoutId);

          if (response.error) {
            setAuthState({
              isLoggedIn: false,
              accessToken: null,
              isLoading: false,
              error: `認証エラー: ${response.error}`,
            });
            return;
          }

          if (response.access_token) {
            // トークンをセッションストレージに保存（ページリロード用）
            sessionStorage.setItem('google_access_token', response.access_token);
            setAuthState({
              isLoggedIn: true,
              accessToken: response.access_token,
              isLoading: false,
              error: null,
            });
          } else {
            // トークンもエラーもない場合（ポップアップを閉じた等）
            setAuthState((prev) => ({ ...prev, isLoading: false }));
          }
        },
      });

      // ログインポップアップを表示
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      setAuthState({
        isLoggedIn: false,
        accessToken: null,
        isLoading: false,
        error: `設定エラー: ${err instanceof Error ? err.message : '不明なエラー'}`,
      });
    }
  }, []);

  // ログアウト処理
  const logout = useCallback(() => {
    sessionStorage.removeItem('google_access_token');
    setAuthState({
      isLoggedIn: false,
      accessToken: null,
      isLoading: false,
      error: null,
    });
  }, []);

  // エラーをクリア
  const clearError = useCallback(() => {
    setAuthState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...authState,
    login,
    logout,
    clearError,
  };
}
