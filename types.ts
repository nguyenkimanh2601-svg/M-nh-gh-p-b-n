export interface Question {
  id: number;
  text: string;
  options: string[]; // Array of 4 options
  correctAnswer: number; // Index 0-3
}

export interface GameState {
  image: string | null;
  piecesOpen: boolean[];
  questions: Question[];
  isMuted: boolean;
  gameWon: boolean;
}

export enum SoundType {
  CORRECT = 'CORRECT',
  WRONG = 'WRONG',
  WIN = 'WIN',
  CLICK = 'CLICK'
}