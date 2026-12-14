export type Reaction = { emoji: string; count: number; mine: boolean; usernames: string[] };

export type Comment = {
  id: string;
  text: string;
  username: string;
  displayName: string;
  createdAt: string;
};

export type Entry = {
  resultId: string;
  isMe: boolean;
  username: string;
  displayName: string;
  display: string;
  success: boolean;
  verified: boolean;
  scoreValue: number | null;
  createdAt: string;
  reactions: Reaction[];
  comments: Comment[];
};

export type Card = {
  userPuzzleId: string;
  puzzle: {
    id: string;
    slug: string;
    name: string;
    url: string;
    emoji: string;
    color: string;
    hasVerification: boolean;
  };
  completed: boolean;
  myResultId: string | null;
  entries: Entry[];
};

export type CatalogPuzzle = {
  id: string;
  slug: string;
  name: string;
  url: string;
  emoji: string;
  color: string;
  hasVerification: boolean;
  added: boolean;
};
