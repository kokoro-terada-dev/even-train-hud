import type { Journey } from "./types";

export const mockJourney: Journey = {
  id: "nagoya-sakae",
  title: "名古屋 → 栄",
  origin: "名古屋",
  destination: "栄",
  legs: [
    {
      id: "jr-1",
      lineName: "JR中央本線",
      destination: "中津川",
      colorLabel: "JR",
      departurePlatform: "7",
      stops: [
        {
          id: "nagoya",
          name: "名古屋",
          arrivalOffsetMinutes: 0,
          departureOffsetMinutes: 1,
        },
        {
          id: "kanayama",
          name: "金山",
          arrivalOffsetMinutes: 5,
          departureOffsetMinutes: 6,
          arrivalPlatform: "1",
        },
        {
          id: "tsurumai",
          name: "鶴舞",
          arrivalOffsetMinutes: 9,
          departureOffsetMinutes: 10,
          arrivalPlatform: "1",
        },
      ],
    },
    {
      id: "subway-1",
      lineName: "地下鉄鶴舞線",
      destination: "上小田井",
      colorLabel: "地下鉄",
      departurePlatform: "2",
      stops: [
        {
          id: "tsurumai-subway",
          name: "鶴舞",
          arrivalOffsetMinutes: 13,
          departureOffsetMinutes: 14,
        },
        {
          id: "kamimaezu",
          name: "上前津",
          arrivalOffsetMinutes: 17,
          departureOffsetMinutes: 18,
          arrivalPlatform: "2",
        },
        {
          id: "fushimi",
          name: "伏見",
          arrivalOffsetMinutes: 21,
          departureOffsetMinutes: 22,
          arrivalPlatform: "2",
        },
      ],
    },
    {
      id: "subway-2",
      lineName: "地下鉄東山線",
      destination: "藤が丘",
      colorLabel: "地下鉄",
      departurePlatform: "1",
      stops: [
        {
          id: "fushimi-higashiyama",
          name: "伏見",
          arrivalOffsetMinutes: 25,
          departureOffsetMinutes: 26,
        },
        {
          id: "sakae",
          name: "栄",
          arrivalOffsetMinutes: 30,
          departureOffsetMinutes: 30,
          arrivalPlatform: "1",
        },
      ],
    },
  ],
};
