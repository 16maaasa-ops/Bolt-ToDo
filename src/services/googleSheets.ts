import { Todo, SHEET_COLUMNS, GOOGLE_CONFIG } from '../types/todo';

// Google Sheets API が読み込まれるまで待機する関数
async function waitForGapi(): Promise<void> {
  return new Promise((resolve) => {
    const checkGapi = () => {
      if (window.gapi?.client?.sheets) {
        resolve();
      // gapi が存在するが sheets が読み込まれていない場合
      } else if (window.gapi) {
        window.gapi.load('client', () => {
          resolve();
        });
      } else {
        setTimeout(checkGapi, 100);
      }
    };
    checkGapi();
  });
}

// Google Sheets クライアントを初期化
async function initSheetsClient(accessToken: string): Promise<void> {
  await waitForGapi();

  // gapi client を初期化
  if (!window.gapi.client.sheets) {
    await new Promise<void>((resolve) => {
      window.gapi.load('client', async () => {
        resolve();
      });
    });
  }
}

// スプレッドシートからToDoデータを取得する
export async function fetchTodos(accessToken: string, spreadsheetId: string): Promise<Todo[]> {
  // クライアント初期化を待機（最低限の初期化のみ）
  await waitForGapi();

  // Google Sheets API を直接 fetch で呼び出す（gapi client の初期化問題を回避）
  const range = 'Sheet1!A2:E'; // ヘッダー行を除外
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'スプレッドシートの読み込みに失敗しました');
  }

  const data = await response.json();
  const values: string[][] = data.values || [];

  // 行データを Todo 型に変換
  // スプレッドシートの構成: ID | タイトル | 内容 | 期日 | 完了
  return values.map((row, index): Todo => ({
    id: row[SHEET_COLUMNS.ID] || `${index + 2}`, // 行番号をIDとして使用
    title: row[SHEET_COLUMNS.TITLE] || '',
    content: row[SHEET_COLUMNS.CONTENT] || '',
    dueDate: row[SHEET_COLUMNS.DUE_DATE] || '',
    completed: row[SHEET_COLUMNS.COMPLETED] === 'TRUE',
  }));
}

// 新しいTodoを追加する
export async function addTodo(
  accessToken: string,
  spreadsheetId: string,
  todo: Omit<Todo, 'id'>
): Promise<Todo> {
  await initSheetsClient(accessToken);

  // 新しいIDを取得するため、既存データ数を確認
  const existingTodos = await fetchTodos(accessToken, spreadsheetId);
  const newId = String(existingTodos.length + 2); // ヘッダー行 + 既存データ数 + 1

  const newTodo: Todo = {
    ...todo,
    id: newId,
  };

  const values = [
    [
      newTodo.id,
      newTodo.title,
      newTodo.content,
      newTodo.dueDate,
      newTodo.completed ? 'TRUE' : 'FALSE',
    ],
  ];

  // API URL を使用して直接リクエスト（POSTではなく、append機能）
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A:E:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'Todoの追加に失敗しました');
  }

  return newTodo;
}

// 既存のTodoを更新する
export async function updateTodo(
  accessToken: string,
  spreadsheetId: string,
  todo: Todo
): Promise<Todo> {
  // 行番号と行位置のマッピング（rowId = id）
  const rowNumber = parseInt(todo.id);

  // todo.id は行番号として保持
  const range = `Sheet1!A${rowNumber}:E${rowNumber}`;

  const values = [
    [
      todo.id,
      todo.title,
      todo.content,
      todo.dueDate,
      todo.completed ? 'TRUE' : 'FALSE',
    ],
  ];

  // API URL を使用してPUT リクエスト
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'Todoの更新に失敗しました');
  }

  return todo;
}

// Todoを削除する（行全体をクリア）
export async function deleteTodo(
  accessToken: string,
  spreadsheetId: string,
  todoId: string
): Promise<void> {
  const rowNumber = parseInt(todoId);
  const range = `Sheet1!A${rowNumber}:E${rowNumber}`;

  // 空の値で更新して行をクリア
  const values = [['', '', '', '', '']];

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'Todoの削除に失敗しました');
  }
}

// スプレッドシートの存在確認
export async function checkSpreadsheetAccess(
  accessToken: string,
  spreadsheetId: string
): Promise<boolean> {
  try {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.ok;
  } catch {
    return false;
  }
}

// 設定値を取得するヘルパー関数
export function getSpreadsheetId(): string {
  return GOOGLE_CONFIG.SPREADSHEET_ID;
}
