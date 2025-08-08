'use client';

import { useState } from 'react';
import { useLeagueData } from '@/hooks/useLeagueData';
import { Team, Tournament, Match } from '@/types';
import Scoreboard from './Scoreboard';
import StandingsTable from './StandingsTable';
import { calculateRoundRobinMatchCount } from '@/lib/storage';

export default function UnifiedDashboard() {
  const { 
    data, 
    isLoaded,
    addTeam, 
    addTournament, 
    setCurrentTournament,
    setCurrentMatch,
    updateTournamentMatch 
  } = useLeagueData();

  // States for quick actions
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [tournamentName, setTournamentName] = useState('');
  const [rounds, setRounds] = useState(1);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [newTeamsForTournament, setNewTeamsForTournament] = useState<string[]>([]);
  const [tempTeamName, setTempTeamName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Current tournament and match
  const currentTournament = data.currentTournamentId 
    ? data.tournaments.find(t => t.id === data.currentTournamentId)
    : null;
  
  const currentMatch = data.currentMatchId && currentTournament
    ? currentTournament.matches.find(m => m.id === data.currentMatchId)
    : null;

  // Quick team creation
  const handleAddTeam = async () => {
    if (!newTeamName.trim()) return;
    
    addTeam({ name: newTeamName.trim() });
    setNewTeamName('');
  };

  // Team selection handlers
  const handleTeamToggle = (teamId: string) => {
    setSelectedTeamIds(prev => 
      prev.includes(teamId) 
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const handleSelectAllTeams = () => {
    setSelectedTeamIds(data.teams.map(team => team.id));
  };

  const handleClearAllTeams = () => {
    setSelectedTeamIds([]);
  };

  // 新しいチームを一時リストに追加
  const handleAddTempTeam = () => {
    if (!tempTeamName.trim()) return;
    if (newTeamsForTournament.includes(tempTeamName.trim())) return;
    
    setNewTeamsForTournament(prev => [...prev, tempTeamName.trim()]);
    setTempTeamName('');
  };

  // 一時リストからチームを削除
  const handleRemoveTempTeam = (teamName: string) => {
    setNewTeamsForTournament(prev => prev.filter(name => name !== teamName));
  };

  // 新しいチームの選択/解除
  const handleNewTeamToggle = (teamName: string) => {
    // 仮のIDを生成（実際の作成時に正式なIDに変換される）
    const tempId = `temp_${teamName}`;
    setSelectedTeamIds(prev => 
      prev.includes(tempId) 
        ? prev.filter(id => id !== tempId)
        : [...prev, tempId]
    );
  };

  // Quick tournament creation with selected teams
  const handleQuickCreateTournament = async () => {
    const totalSelectedCount = selectedTeamIds.length;
    if (!tournamentName.trim() || totalSelectedCount < 2) return;

    setIsCreating(true);
    try {
      // 1. まず新しいチームを作成
      const newlyCreatedTeams: Team[] = [];
      for (const teamName of newTeamsForTournament) {
        const tempId = `temp_${teamName}`;
        if (selectedTeamIds.includes(tempId)) {
          // 新しいチームを作成
          addTeam({ name: teamName });
          
          // 作成されたチームを取得（最新のデータから）
          const createdTeam = data.teams.find(t => t.name === teamName) || {
            id: crypto.randomUUID(),
            name: teamName
          };
          newlyCreatedTeams.push(createdTeam);
        }
      }

      // 2. 既存チームと新チームを組み合わせ
      const existingSelectedTeams = data.teams.filter(team => selectedTeamIds.includes(team.id));
      const allSelectedTeams = [...existingSelectedTeams, ...newlyCreatedTeams];
      
      // 3. 大会を作成
      const tournamentId = addTournament(
        tournamentName.trim(),
        `${allSelectedTeams.length}チーム ${rounds}周回のリーグ戦`,
        allSelectedTeams,
        rounds,
        true, // enableHalftime
        new Date()
      );
      
      // 4. フォームをリセット
      setTournamentName('');
      setRounds(1);
      setSelectedTeamIds([]);
      setNewTeamsForTournament([]);
      setShowQuickCreate(false);
    } catch (error) {
      console.error('Failed to create tournament:', error);
    } finally {
      setIsCreating(false);
    }
  };

  // Get selected teams (existing + new)
  const existingSelectedTeams = data.teams.filter(team => selectedTeamIds.includes(team.id));
  const selectedNewTeams = newTeamsForTournament.filter(teamName => 
    selectedTeamIds.includes(`temp_${teamName}`)
  );
  const totalSelectedTeams = existingSelectedTeams.length + selectedNewTeams.length;

  // Start match from tournament
  const handleStartMatch = (match: Match) => {
    setCurrentMatch(match.id);
  };

  // Quick result entry
  const handleQuickResult = (matchId: string, homeScore: number, awayScore: number) => {
    if (!currentTournament) return;
    
    updateTournamentMatch(currentTournament.id, matchId, {
      homeScore,
      awayScore,
      status: 'finished'
    });
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            ⚽ サッカーリーグ管理システム
          </h1>
          <p className="text-gray-600">
            簡単操作でチーム作成から試合管理まで一括対応
          </p>
        </header>

        {/* Quick Actions */}
        <div className="mb-6 bg-white rounded-lg shadow-md p-4">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">🚀 クイックアクション</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Quick Team Add */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="チーム名を入力"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddTeam()}
                className="flex-1 px-3 py-2 text-sm border rounded focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleAddTeam}
                disabled={!newTeamName.trim()}
                className="px-4 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 disabled:opacity-50"
              >
                追加
              </button>
            </div>

            {/* Quick Tournament Create */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowQuickCreate(!showQuickCreate);
                  // 初期選択を全チームに設定
                  if (!showQuickCreate && selectedTeamIds.length === 0) {
                    setSelectedTeamIds(data.teams.map(team => team.id));
                  }
                }}
                className="flex-1 px-4 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                disabled={data.teams.length < 2}
              >
                {showQuickCreate ? 'キャンセル' : '大会を即席作成'}
              </button>
            </div>

            {/* Current Status */}
            <div className="text-sm text-gray-600">
              <div>チーム: {data.teams.length}個</div>
              <div>大会: {data.tournaments.length}個</div>
            </div>
          </div>

          {/* Quick Tournament Creation Form */}
          {showQuickCreate && (
            <div className="mt-4 p-4 bg-gray-50 rounded border">
              <h3 className="font-medium text-gray-800 mb-3">📋 大会設定</h3>
              
              {/* 基本設定 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <input
                  type="text"
                  placeholder="大会名（例：春季リーグ）"
                  value={tournamentName}
                  onChange={(e) => setTournamentName(e.target.value)}
                  className="px-3 py-2 text-sm border rounded focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={rounds}
                  onChange={(e) => setRounds(parseInt(e.target.value))}
                  className="px-3 py-2 text-sm border rounded focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>1周回</option>
                  <option value={2}>2周回</option>
                  <option value={3}>3周回</option>
                </select>
              </div>

              {/* 参加チーム選択 */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">
                    参加チーム選択 ({totalSelectedTeams}チーム)
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={handleSelectAllTeams}
                      className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                      disabled={selectedTeamIds.filter(id => !id.startsWith('temp_')).length === data.teams.length}
                    >
                      既存全選択
                    </button>
                    <button
                      onClick={handleClearAllTeams}
                      className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded hover:bg-gray-200"
                      disabled={selectedTeamIds.length === 0}
                    >
                      全解除
                    </button>
                  </div>
                </div>

                {/* 既存チーム */}
                {data.teams.length > 0 && (
                  <div className="mb-3">
                    <h4 className="text-xs font-medium text-gray-600 mb-2">既存チーム:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-24 overflow-y-auto border rounded p-2 bg-gray-50">
                      {data.teams.map(team => (
                        <label key={team.id} className="flex items-center text-sm">
                          <input
                            type="checkbox"
                            checked={selectedTeamIds.includes(team.id)}
                            onChange={() => handleTeamToggle(team.id)}
                            className="mr-2"
                          />
                          <span className="truncate">{team.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* 新しいチーム追加 */}
                <div className="mb-3">
                  <h4 className="text-xs font-medium text-gray-600 mb-2">新しいチームを追加:</h4>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="チーム名を入力"
                      value={tempTeamName}
                      onChange={(e) => setTempTeamName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddTempTeam()}
                      className="flex-1 px-2 py-1 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      onClick={handleAddTempTeam}
                      disabled={!tempTeamName.trim()}
                      className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 disabled:opacity-50"
                    >
                      追加
                    </button>
                  </div>

                  {/* 新しく追加されたチーム */}
                  {newTeamsForTournament.length > 0 && (
                    <div className="border rounded p-2 bg-green-50">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {newTeamsForTournament.map(teamName => (
                          <div key={teamName} className="flex items-center justify-between text-sm">
                            <label className="flex items-center flex-1">
                              <input
                                type="checkbox"
                                checked={selectedTeamIds.includes(`temp_${teamName}`)}
                                onChange={() => handleNewTeamToggle(teamName)}
                                className="mr-2"
                              />
                              <span className="truncate">{teamName}</span>
                            </label>
                            <button
                              onClick={() => handleRemoveTempTeam(teamName)}
                              className="ml-2 text-red-500 hover:text-red-700 text-xs"
                              title="削除"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 大会情報プレビュー */}
              {totalSelectedTeams >= 2 && (
                <div className="mb-4 p-3 bg-blue-50 rounded">
                  <div className="text-sm text-blue-700">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div><strong>参加:</strong> {totalSelectedTeams}チーム</div>
                      <div><strong>周回:</strong> {rounds}周回</div>
                      <div><strong>試合数:</strong> {calculateRoundRobinMatchCount(totalSelectedTeams, rounds)}試合</div>
                      <div><strong>予想時間:</strong> {Math.round(calculateRoundRobinMatchCount(totalSelectedTeams, rounds) * 10 / 60)}時間</div>
                    </div>
                    
                    {/* 選択されたチーム名を表示 */}
                    <div className="mt-2 pt-2 border-t border-blue-200">
                      <div className="text-xs text-blue-600">
                        <strong>参加チーム:</strong> 
                        {existingSelectedTeams.map(team => (
                          <span key={team.id} className="inline-block bg-blue-100 text-blue-800 px-1 py-0.5 rounded mx-1 text-xs">
                            {team.name}
                          </span>
                        ))}
                        {selectedNewTeams.map(teamName => (
                          <span key={teamName} className="inline-block bg-green-100 text-green-800 px-1 py-0.5 rounded mx-1 text-xs">
                            {teamName} (新)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 作成ボタン */}
              <button
                onClick={handleQuickCreateTournament}
                disabled={!tournamentName.trim() || totalSelectedTeams < 2 || isCreating}
                className="w-full px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50"
              >
                {isCreating 
                  ? '作成中...' 
                  : totalSelectedTeams < 2 
                  ? '最低2チーム必要です' 
                  : `${totalSelectedTeams}チームの大会を作成`
                }
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Current Match */}
          <div className="lg:col-span-2">
            {currentMatch ? (
              <Scoreboard match={currentMatch} />
            ) : (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">📋 試合選択</h3>
                
                {!currentTournament ? (
                  <div className="text-center py-8">
                    <div className="text-gray-400 mb-4">
                      <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-gray-600">
                      まず大会を作成してください
                    </p>
                  </div>
                ) : (
                  <div>
                    <h4 className="font-medium text-gray-700 mb-3">
                      {currentTournament.name} の試合一覧
                    </h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {currentTournament.matches.map((match) => (
                        <div
                          key={match.id}
                          className={`flex items-center justify-between p-3 rounded border ${
                            match.status === 'finished' 
                              ? 'bg-green-50 border-green-200' 
                              : match.status === 'live'
                              ? 'bg-blue-50 border-blue-200'
                              : 'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="flex-1">
                            <div className="font-medium text-sm">
                              {match.homeTeam.name} vs {match.awayTeam.name}
                            </div>
                            {match.status === 'finished' && (
                              <div className="text-sm text-gray-600">
                                {match.homeScore} - {match.awayScore}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex gap-2">
                            {match.status === 'scheduled' && (
                              <button
                                onClick={() => handleStartMatch(match)}
                                className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                              >
                                開始
                              </button>
                            )}
                            
                            {match.status === 'finished' && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleQuickResult(match.id, match.homeScore + 1, match.awayScore)}
                                  className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded hover:bg-gray-300"
                                  title="ホーム+1"
                                >
                                  H+
                                </button>
                                <button
                                  onClick={() => handleQuickResult(match.id, match.homeScore, match.awayScore + 1)}
                                  className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded hover:bg-gray-300"
                                  title="アウェイ+1"
                                >
                                  A+
                                </button>
                                <button
                                  onClick={() => handleStartMatch(match)}
                                  className="px-2 py-1 bg-yellow-500 text-white text-xs rounded hover:bg-yellow-600"
                                  title="再開"
                                >
                                  再開
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Tournament Management & Standings */}
          <div className="space-y-6">
            {/* Tournament Selector */}
            <div className="bg-white rounded-lg shadow-md p-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">🏆 大会選択</h3>
              
              {data.tournaments.length === 0 ? (
                <p className="text-gray-500 text-sm">大会がありません</p>
              ) : (
                <div className="space-y-2">
                  {data.tournaments.map((tournament) => (
                    <button
                      key={tournament.id}
                      onClick={() => setCurrentTournament(tournament.id)}
                      className={`w-full text-left p-3 rounded text-sm transition-colors ${
                        currentTournament?.id === tournament.id
                          ? 'bg-blue-100 border border-blue-300'
                          : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
                      }`}
                    >
                      <div className="font-medium">{tournament.name}</div>
                      <div className="text-xs text-gray-600">
                        {tournament.teams.length}チーム • 
                        {tournament.matches.filter(m => m.status === 'finished').length}/{tournament.matches.length}試合完了
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Current Tournament Standings */}
            {currentTournament && (
              <div className="bg-white rounded-lg shadow-md p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">
                  📊 {currentTournament.name} 順位表
                </h3>
                <StandingsTable standings={currentTournament.standings} compact />
              </div>
            )}

            {/* Teams Quick View */}
            <div className="bg-white rounded-lg shadow-md p-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">👥 チーム一覧</h3>
              {data.teams.length === 0 ? (
                <p className="text-gray-500 text-sm">チームを追加してください</p>
              ) : (
                <div className="space-y-1">
                  {data.teams.map((team, index) => (
                    <div key={team.id} className="flex items-center text-sm p-2 bg-gray-50 rounded">
                      <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs mr-2">
                        {index + 1}
                      </span>
                      {team.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}