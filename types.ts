
export type OperationResult = 'WIN' | 'LOSS' | 'PENDING';

export interface Operation {
  id: string;
  order: number;
  entryValue: number;
  result: OperationResult;
  level: 1 | 2; // 1 for base entry, 2 for Soro hand
  payout: number;
  accumulatedLoss: number;
  timestamp: Date;
}

export interface StrategyConfig {
  initialBank: number;
  goalPercentage: number;
  initialEntry: number;
  payoutPercentage: number;
}
