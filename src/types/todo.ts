// ToDoアイテムの型定義
// Google スプレッドシートの1行分のデータを表す

export interface Todo {
  id: string;        // 一意のID（行番号を使用）
  title: string;     // タイトル
  content: string;   // 内容（詳細）
  dueDate: string;   // 期日（YYYY-MM-DD形式）
  completed: boolean; // 完了フラグ
}

// スプレッドシートから読み込んだ行データを Todo 型に変換するときのインデックス
export const SHEET_COLUMNS = {
  ID: 0,
  TITLE: 1,
  CONTENT: 2,
  DUE_DATE: 3,
  COMPLETED: 4,
} as const;

// Google API認証用の設定
export const GOOGLE_CONFIG = {
  // Google Cloud Console で設定する必要があります
  // APIキーは環境変数から読み込むか、ここに直接設定してください
  API_KEY: import.meta.env.VITE_GOOGLE_API_KEY || '',
  CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  // スプレッドシートID（初回使用時に設定）
  SPREADSHEET_ID: import.meta.env.VITE_GOOGLE_SPREADSHEET_ID || '',
  // 必要なスコープ（権限）
  SCOPES: [
    'https://www.googleapis.com/auth/spreadsheets',
  ],
};
