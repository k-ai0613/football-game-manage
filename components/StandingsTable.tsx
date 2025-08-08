'use client';

import { Standing } from '@/types';

interface StandingsTableProps {
  standings: Standing[];
  compact?: boolean;
}

export default function StandingsTable({ standings, compact = false }: StandingsTableProps) {
  if (standings.length === 0) {
    return (
      <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
        <p>チームが登録されていません</p>
        <p className="text-sm mt-2">チーム管理画面からチームを追加してください</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full" style={{ borderCollapse: 'separate', borderSpacing: '0' }}>
        <thead>
          <tr style={{ backgroundColor: 'var(--secondary-color)' }}>
            <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>順位</th>
            <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>チーム</th>
            {!compact && (
              <>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>試合</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>勝</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>分</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>負</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>得点</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>失点</th>
                <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>得失差</th>
              </>
            )}
            <th className="px-4 py-3 text-center text-sm font-semibold" style={{ color: 'var(--text-primary)', borderBottom: '2px solid var(--accent-green)' }}>勝点</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((standing, index) => (
            <tr 
              key={standing.teamId}
              className="group hover:bg-opacity-80 transition-all duration-200"
              style={{
                backgroundColor: index === 0 ? 'rgba(0, 255, 136, 0.08)' : 
                                index === 1 ? 'rgba(255, 167, 38, 0.08)' :
                                index === 2 ? 'rgba(255, 107, 53, 0.08)' : 
                                'transparent',
                borderLeft: index < 3 ? '3px solid' : '3px solid transparent',
                borderLeftColor: index === 0 ? 'var(--success-color)' :
                               index === 1 ? 'var(--warning-color)' :
                               index === 2 ? 'var(--accent-orange)' : 'transparent'
              }}
            >
              <td className="px-4 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <div className="flex items-center">
                  <span 
                    className="text-sm font-bold"
                    style={{
                      color: index === 0 ? 'var(--success-color)' :
                            index === 1 ? 'var(--warning-color)' :
                            index === 2 ? 'var(--accent-orange)' : 'var(--text-secondary)'
                    }}
                  >
                    {index + 1}
                  </span>
                  {index === 0 && <span className="ml-2 px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: 'var(--success-color)', color: 'var(--primary-color)' }}>1ST</span>}
                  {index === 1 && <span className="ml-2 px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: 'var(--warning-color)', color: 'var(--primary-color)' }}>2ND</span>}
                  {index === 2 && <span className="ml-2 px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: 'var(--accent-orange)', color: 'var(--primary-color)' }}>3RD</span>}
                </div>
              </td>
              <td className="px-4 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <div className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {standing.team.name}
                </div>
              </td>
              {!compact && (
                <>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)' }}>{standing.played}</td>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--success-color)', borderBottom: '1px solid var(--border-color)' }}>
                    {standing.won}
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--warning-color)', borderBottom: '1px solid var(--border-color)' }}>
                    {standing.drawn}
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--danger-color)', borderBottom: '1px solid var(--border-color)' }}>
                    {standing.lost}
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)' }}>{standing.goalsFor}</td>
                  <td className="px-4 py-3 text-center text-sm font-medium" style={{ color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)' }}>{standing.goalsAgainst}</td>
                  <td 
                    className="px-4 py-3 text-center text-sm font-medium"
                    style={{
                      color: standing.goalDifference > 0 ? 'var(--success-color)' :
                            standing.goalDifference < 0 ? 'var(--danger-color)' : 'var(--text-secondary)',
                      borderBottom: '1px solid var(--border-color)'
                    }}
                  >
                    {standing.goalDifference > 0 ? '+' : ''}{standing.goalDifference}
                  </td>
                </>
              )}
              <td className="px-4 py-3 text-center" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <span className="font-bold text-xl" style={{ color: 'var(--accent-green)', textShadow: '0 0 8px rgba(0, 255, 136, 0.3)' }}>
                  {standing.points}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!compact && standings.length > 0 && (
        <div className="mt-4 text-xs space-y-1" style={{ color: 'var(--text-muted)' }}>
          <div>勝点: 勝利 3点、引分 1点、敗戦 0点</div>
          <div>順位決定: 勝点 → 得失点差 → 総得点の順</div>
        </div>
      )}
    </div>
  );
}