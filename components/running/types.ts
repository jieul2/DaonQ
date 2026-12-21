export interface RunningLogItem {
  _id: string;
  userEmail: string;
  userName?: string;
  date: string;
  distanceKm: number;
  durationMinutes: number;
  pace: string;
  calories: number;
  heartRateAvg?: number;
  cadence?: number;
  location?: string;
  shoes?: string;
  weather?: string;
  memo?: string;
  proofImageUrl?: string;
  aiFeedback?: string;
  createdAt: string;
}

export interface RunningStats {
  totalRuns: number;
  totalDistanceKm: number;
  totalDurationMinutes: number;
  totalCalories: number;
  avgPace: string;
}
