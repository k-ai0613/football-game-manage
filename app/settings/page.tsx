'use client';

import { useState, useRef } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { exportLeagueData, importLeagueData, clearLeagueData } from '@/lib/storage';

export default function SettingsPage() {
  const { data, isLoaded, refreshData } = useLeagueData();
  const [importStatus, setImportStatus] = useState<'success' | 'error' | null>(null);
  const [importMessage, setImportMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">データを読み込み中...</p>
        </div>
      </div>
    );
  }

  const handleExport = () => {
    const dataStr = exportLeagueData();
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `football_league_data_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const success = importLeagueData(content);
        
        if (success) {
          setImportStatus('success');
          setImportMessage('データが正常にインポートされました');
          refreshData();
        } else {
          setImportStatus('error');
          setImportMessage('データの形式が正しくありません');
        }
      } catch (error) {
        setImportStatus('error');
        setImportMessage('ファイルの読み込みに失敗しました');
      }
    };
    
    reader.readAsText(file);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClearData = () => {
    const confirmed = confirm(
      '全てのデータを削除しますか？この操作は取り消せません。\n\n削除されるデータ:\n・全てのチーム情報\n・全ての選手情報\n・全ての試合データ\n・順位表データ'
    );
    
    if (confirmed) {
      clearLeagueData();
      refreshData();
      alert('全てのデータが削除されました');
    }
  };

  const handleCloseMessage = () => {
    setImportStatus(null);
    setImportMessage('');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">設定</h1>
              <p className="text-gray-600">データの管理とシステム設定</p>
            </div>
            <a
              href="/"
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              ホームに戻る
            </a>
          </div>
        </header>

        {/* インポート結果メッセージ */}
        {importStatus && (
          <div className={`p-4 rounded-lg mb-6 ${
            importStatus === 'success' ? 'bg-green-100 text-green-800 border border-green-200' :
            'bg-red-100 text-red-800 border border-red-200'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="mr-2">
                  {importStatus === 'success' ? '✅' : '❌'}
                </div>
                <span>{importMessage}</span>
              </div>
              <button
                onClick={handleCloseMessage}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {/* データ管理 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6">データ管理</h2>
            
            <div className="space-y-4">
              {/* エクスポート */}
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-800 mb-2">データエクスポート</h3>
                <p className="text-gray-600 text-sm mb-4">
                  現在のリーグデータをJSONファイルとして保存します。バックアップやデータ移行に使用できます。
                </p>
                <button
                  onClick={handleExport}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  データをダウンロード
                </button>
              </div>

              {/* インポート */}
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-800 mb-2">データインポート</h3>
                <p className="text-gray-600 text-sm mb-4">
                  以前にエクスポートしたJSONファイルを読み込んで、データを復元します。
                  現在のデータは上書きされますのでご注意ください。
                </p>
                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="text-xs text-gray-500">
                    対応ファイル形式: JSON (.json)
                  </p>
                </div>
              </div>

              {/* データ削除 */}
              <div className="border rounded-lg p-4 border-red-200">
                <h3 className="font-medium text-red-800 mb-2">全データ削除</h3>
                <p className="text-red-600 text-sm mb-4">
                  全てのリーグデータを削除します。この操作は取り消せません。
                  削除前に必要に応じてデータをエクスポートしてください。
                </p>
                <button
                  onClick={handleClearData}
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  全データを削除
                </button>
              </div>
            </div>
          </div>

          {/* 現在のデータ情報 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6">現在のデータ</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600">{data.teams.length}</div>
                <div className="text-sm text-blue-700">チーム</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600">{data.players.length}</div>
                <div className="text-sm text-green-700">選手</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded">
                <div className="text-2xl font-bold text-yellow-600">{data.matches.length}</div>
                <div className="text-sm text-yellow-700">試合</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded">
                <div className="text-2xl font-bold text-purple-600">
                  {data.matches.reduce((sum, match) => sum + match.cards.length, 0)}
                </div>
                <div className="text-sm text-purple-700">カード</div>
              </div>
            </div>

            <div className="text-sm text-gray-600">
              <p>最終更新: {new Date(data.lastUpdated).toLocaleString('ja-JP')}</p>
            </div>
          </div>

          {/* システム情報 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6">システム情報</h2>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">データ保存方法:</span>
                <span className="font-medium">ブラウザ内 LocalStorage</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">リアルタイム同期:</span>
                <span className="font-medium">手動エクスポート/インポート</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">データ永続化:</span>
                <span className="font-medium">ブラウザ依存</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">推奨バックアップ頻度:</span>
                <span className="font-medium">週1回</span>
              </div>
            </div>

            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
              <h4 className="font-medium text-yellow-800 mb-2">重要な注意事項</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• データはブラウザ内にのみ保存されます</li>
                <li>• ブラウザのキャッシュをクリアするとデータが失われます</li>
                <li>• 定期的なデータエクスポートを推奨します</li>
                <li>• 異なるブラウザ間でのデータ共有は手動で行ってください</li>
              </ul>
            </div>
          </div>

          {/* ナビゲーション */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">その他のページ</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <a
                href="/teams"
                className="block p-4 bg-blue-50 rounded hover:bg-blue-100 transition-colors"
              >
                <div className="font-medium text-blue-800">チーム管理</div>
                <div className="text-sm text-blue-600">チーム・選手の追加・編集</div>
              </a>
              <a
                href="/standings"
                className="block p-4 bg-green-50 rounded hover:bg-green-100 transition-colors"
              >
                <div className="font-medium text-green-800">順位表</div>
                <div className="text-sm text-green-600">完全な順位表と統計</div>
              </a>
              <a
                href="/matches"
                className="block p-4 bg-purple-50 rounded hover:bg-purple-100 transition-colors"
              >
                <div className="font-medium text-purple-800">試合履歴</div>
                <div className="text-sm text-purple-600">全試合の結果と詳細</div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}