export interface Game {
  id: string;
  user_id: string;
  name?: string;
  date: string;
  time?: string;
  opponent: string;
  location?: string;
  result?: 'win' | 'loss' | 'tie';
  goals_against: number;
  shots_faced: number;
  save_percentage: number;
  game_format: 'halves' | 'quarters';
  team_score?: number;
  opponent_score?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Shot {
  id: string;
  game_id: string;
  x_position: number;
  y_position: number;
  result: 'save' | 'goal' | 'miss';
  period: 'half_1' | 'half_2' | 'q1' | 'q2' | 'q3' | 'q4';
  shot_type?: 'wrist' | 'slap' | 'snap' | 'backhand' | 'deflection' | 'other';
  timestamp?: string;
  created_at: string;
}

export interface Practice {
  id: string;
  user_id: string;
  name?: string;
  date: string;
  time?: string;
  location?: string;
  focus_areas?: string[];
  notes?: string;
  created_at: string;
}

export interface PracticeShot {
  id: string;
  practice_id: string;
  x_position: number;
  y_position: number;
  result: 'save' | 'goal';
  shot_type?: 'wrist' | 'slap' | 'snap' | 'backhand' | 'deflection' | 'other';
  timestamp: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  team?: string;
  position: 'goalie';
  created_at: string;
  updated_at: string;
}
