import { LeagueData, Team, Match, Standing, Tournament } from '@/types';

const STORAGE_KEY = 'football_league_data';

const defaultData: LeagueData = {
  teams: [],
  players: [],
  matches: [],
  standings: [],
  tournaments: [],
  lastUpdated: Date.now(),
};

export const loadLeagueData = (): LeagueData => {
  if (typeof window === 'undefined') return defaultData;
  
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaultData;
    
    const data = JSON.parse(saved) as LeagueData;
    return {
      ...defaultData,
      ...data,
      lastUpdated: data.lastUpdated || Date.now(),
    };
  } catch (error) {
    console.error('Failed to load league data:', error);
    return defaultData;
  }
};

export const saveLeagueData = (data: LeagueData): void => {
  if (typeof window === 'undefined') return;
  
  try {
    const updatedData = {
      ...data,
      lastUpdated: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedData));
  } catch (error) {
    console.error('Failed to save league data:', error);
  }
};

export const exportLeagueData = (): string => {
  const data = loadLeagueData();
  return JSON.stringify(data, null, 2);
};

export const importLeagueData = (jsonData: string): boolean => {
  try {
    const data = JSON.parse(jsonData) as LeagueData;
    
    // Validate required fields
    if (!data.teams || !data.matches || !data.standings) {
      throw new Error('Invalid data format');
    }
    
    saveLeagueData(data);
    return true;
  } catch (error) {
    console.error('Failed to import league data:', error);
    return false;
  }
};

export const clearLeagueData = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
};

// Generate multi-round league matches with fair scheduling
export const generateRoundRobinMatches = (
  teams: Team[], 
  rounds: number = 1, 
  startDate: Date = new Date()
): Omit<Match, 'id'>[] => {
  const matches: Omit<Match, 'id'>[] = [];
  const teamCount = teams.length;

  if (teamCount < 2 || rounds < 1) {
    return matches;
  }

  // シンプルな公平スケジューリング（ラウンド分散方式）
  const generateFairRoundRobin = (teamsArray: Team[]): Array<{home: Team, away: Team}> => {
    const fairMatches: Array<{home: Team, away: Team}> = [];
    const n = teamsArray.length;
    
    if (n < 2) return fairMatches;
    
    // 全ての対戦組み合わせを生成
    const allPairs: Array<{home: Team, away: Team}> = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        allPairs.push({
          home: teamsArray[i],
          away: teamsArray[j]
        });
      }
    }
    
    // 各チームの連戦を避けるため、試合をラウンド別に分散配置
    const usedTeamsInRound = new Set<string>();
    const remainingMatches = [...allPairs];
    
    while (remainingMatches.length > 0) {
      usedTeamsInRound.clear();
      
      // 現在のラウンドで実行可能な試合を選択
      for (let i = remainingMatches.length - 1; i >= 0; i--) {
        const match = remainingMatches[i];
        
        // このラウンドでまだ試合をしていないチーム同士なら追加
        if (!usedTeamsInRound.has(match.home.id) && !usedTeamsInRound.has(match.away.id)) {
          fairMatches.push(match);
          usedTeamsInRound.add(match.home.id);
          usedTeamsInRound.add(match.away.id);
          remainingMatches.splice(i, 1);
        }
      }
      
      // 無限ループ防止：残りの試合があるのに誰も選択されない場合
      if (usedTeamsInRound.size === 0 && remainingMatches.length > 0) {
        // 残りの試合を順次追加
        fairMatches.push(...remainingMatches);
        break;
      }
    }
    
    return fairMatches;
  };

  const currentDate = new Date(startDate);
  
  // 指定された周回数だけ公平な総当たり戦を生成
  for (let round = 1; round <= rounds; round++) {
    const roundMatches = generateFairRoundRobin(teams);
    
    for (const matchPair of roundMatches) {
      // 奇数周回：ホーム・アウェイそのまま
      // 偶数周回：ホーム・アウェイを入れ替え（より公平性を保つため）
      const isEvenRound = round % 2 === 0;
      const actualHome = isEvenRound ? matchPair.away : matchPair.home;
      const actualAway = isEvenRound ? matchPair.home : matchPair.away;
      
      matches.push({
        homeTeamId: actualHome.id,
        awayTeamId: actualAway.id,
        homeTeam: actualHome,
        awayTeam: actualAway,
        date: currentDate.toISOString().split('T')[0],
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        homeGoals: [],
        awayGoals: [],
        cards: [],
        timer: {
          isRunning: false,
          currentTime: 0,
          period: 'first',
          periodDuration: 480, // 8分デフォルト
          showTimeLimit: true,
        },
      });
      
      // 次の試合は翌日（または指定間隔）
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }

  return matches;
};

// Calculate total matches needed for multi-round league
export const calculateRoundRobinMatchCount = (teamCount: number, rounds: number = 1): number => {
  if (teamCount < 2 || rounds < 1) return 0;
  const singleRoundMatches = (teamCount * (teamCount - 1)) / 2;
  return singleRoundMatches * rounds;
};

// Create new tournament
export const createTournament = (
  name: string,
  description: string,
  selectedTeams: Team[],
  rounds: number = 1,
  enableHalftime: boolean = true,
  startDate?: Date
): Tournament => {
  const tournament: Tournament = {
    id: crypto.randomUUID(),
    name,
    description,
    status: 'planning',
    createdAt: new Date().toISOString(),
    startDate: startDate?.toISOString().split('T')[0],
    teams: selectedTeams,
    matches: [],
    standings: [],
    rounds,
    enableHalftime,
  };

  // Generate matches for the tournament
  const matches = generateRoundRobinMatches(selectedTeams, rounds, startDate);
  tournament.matches = matches.map(match => ({
    ...match,
    id: crypto.randomUUID(),
  }));

  // Calculate initial standings
  tournament.standings = calculateStandings(selectedTeams, tournament.matches);

  return tournament;
};

// Calculate standings from matches
export const calculateStandings = (teams: Team[], matches: Match[]): Standing[] => {
  const standings: Standing[] = teams.map(team => ({
    teamId: team.id,
    team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
  }));

  matches
    .filter(match => match.status === 'finished')
    .forEach(match => {
      const homeStanding = standings.find(s => s.teamId === match.homeTeamId);
      const awayStanding = standings.find(s => s.teamId === match.awayTeamId);
      
      if (!homeStanding || !awayStanding) return;

      // Update games played
      homeStanding.played++;
      awayStanding.played++;

      // Update goals
      homeStanding.goalsFor += match.homeScore;
      homeStanding.goalsAgainst += match.awayScore;
      awayStanding.goalsFor += match.awayScore;
      awayStanding.goalsAgainst += match.homeScore;

      // Update win/draw/loss
      if (match.homeScore > match.awayScore) {
        homeStanding.won++;
        homeStanding.points += 3;
        awayStanding.lost++;
      } else if (match.homeScore < match.awayScore) {
        awayStanding.won++;
        awayStanding.points += 3;
        homeStanding.lost++;
      } else {
        homeStanding.drawn++;
        homeStanding.points += 1;
        awayStanding.drawn++;
        awayStanding.points += 1;
      }
    });

  // Calculate goal difference
  standings.forEach(standing => {
    standing.goalDifference = standing.goalsFor - standing.goalsAgainst;
  });

  // Sort standings
  return standings.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });
};