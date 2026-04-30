export type IsoDate = string; // YYYY-MM-DD (UTC)

export type Question = {
  id: string;
  ord: number;
  text: string;
};

export type DailyQuestion = {
  date: IsoDate;
  question: Question;
};

export type Answer = {
  id: string;
  date: IsoDate;
  question_id: string;
  answer: boolean;
  reason: string | null;
  country_code: string | null;
  created_at: string;
};

export type CountryStat = {
  country_code: string;
  yes_count: number;
  no_count: number;
};

export type GlobeStats = {
  date: IsoDate;
  total_yes: number;
  total_no: number;
  countries: CountryStat[];
};

export type Stranger = {
  reason: string;
  country_code: string | null;
  answer: boolean;
};

export type Profile = {
  id: string;
  country_code: string | null;
  current_streak: number;
  longest_streak: number;
  last_answered_date: IsoDate | null;
};

export type HistoryItem = {
  date: IsoDate;
  question_text: string;
  question_id: string;
  my_answer: boolean | null;
  my_reason: string | null;
  total_yes: number;
  total_no: number;
};

export type Cursor = string | null;

export type Paginated<T> = {
  items: T[];
  next_cursor: Cursor;
};
