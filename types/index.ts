export interface Team {
  id: string;
  name: string;
  logo?: string;
}

export interface Player {
  id: string;
  name: string;
  number: number;
  teamId: string;
  position: string;
}

export interface Goal {
  id: string;
  playerId: string;
  playerName: string;
  time: number;
  isOwnGoal?: boolean;
}

export interface Card {
  id: string;
  matchId: string;
  playerId: string;
  playerName: string;
  type: 'yellow' | 'red';
  time: number;
  reason?: string;
}

export interface MatchTimer {
  isRunning: boolean;
  currentTime: number;
  period: 'first' | 'second' | 'halftime' | 'finished';
  startTime?: number;
  periodDuration: number; // 秒単位（例：480秒 = 8分）
  showTimeLimit: boolean; // 制限時間表示の有無
}

export interface Match {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: Team;
  awayTeam: Team;
  date: string;
  status: 'scheduled' | 'live' | 'finished';
  homeScore: number;
  awayScore: number;
  homeGoals: Goal[];
  awayGoals: Goal[];
  cards: Card[];
  timer: MatchTimer;
}

export interface Standing {
  teamId: string;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface Tournament {
  id: string;
  name: string;
  description?: string;
  status: 'planning' | 'active' | 'completed';
  createdAt: string;
  startDate?: string;
  endDate?: string;
  teams: Team[];
  matches: Match[];
  standings: Standing[];
  rounds: number;
  enableHalftime: boolean; // 後半機能の有効/無効
}

export interface LeagueData {
  teams: Team[];
  players: Player[];
  matches: Match[];
  standings: Standing[];
  tournaments: Tournament[];
  currentTournamentId?: string;
  currentMatchId?: string;
  lastUpdated: number;
}