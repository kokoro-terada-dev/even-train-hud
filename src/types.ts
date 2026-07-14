export type StationStop = {
  id: string;
  name: string;
  arrivalOffsetMinutes: number;
  departureOffsetMinutes: number;
  arrivalPlatform?: string;
};

export type JourneyLeg = {
  id: string;
  lineName: string;
  destination: string;
  colorLabel: string;
  departurePlatform: string;
  stops: StationStop[];
};

export type Journey = {
  id: string;
  title: string;
  origin: string;
  destination: string;
  legs: JourneyLeg[];
};

export type JourneyStatus =
  | "setup"
  | "waiting"
  | "confirming"
  | "riding"
  | "transfer-alert"
  | "transfer-waiting"
  | "completed"
  | "missed";

export type TimeScale = 1 | 10 | 30 | 60;
