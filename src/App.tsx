import { useEffect, useMemo, useRef, useState } from "react";
import { mockJourney } from "./mockJourney";
import type {
  JourneyLeg,
  JourneyStatus,
  StationStop,
  TimeScale,
} from "./types";
import { addMinutes, clamp, diffMinutes, formatTime } from "./time";

const TRANSFER_ALERT_MINUTES = 3;
const STORAGE_KEY = "train-hud-active-session-v1";

type StoredSession = {
  journeyStart: string | null;
  simulatedNow: string;
  savedAt: string;
  timeScale: TimeScale;
  status: JourneyStatus;
  confirmedLegIndex: number | null;
  askedLegIndexes: number[];
};

const loadStoredSession = (): StoredSession | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
};

type ActiveSegment = {
  legIndex: number;
  from: StationStop;
  to: StationStop;
  progress: number;
};

const findActiveSegment = (
  elapsedMinutes: number,
  legs: JourneyLeg[]
): ActiveSegment | null => {
  for (let legIndex = 0; legIndex < legs.length; legIndex += 1) {
    const stops = legs[legIndex].stops;

    for (let stopIndex = 0; stopIndex < stops.length - 1; stopIndex += 1) {
      const from = stops[stopIndex];
      const to = stops[stopIndex + 1];

      if (
        elapsedMinutes >= from.departureOffsetMinutes &&
        elapsedMinutes <= to.arrivalOffsetMinutes
      ) {
        const duration =
          to.arrivalOffsetMinutes - from.departureOffsetMinutes;
        const progress =
          duration <= 0
            ? 1
            : clamp(
                (elapsedMinutes - from.departureOffsetMinutes) / duration,
                0,
                1
              );

        return { legIndex, from, to, progress };
      }
    }
  }

  return null;
};

const getLegDepartureOffset = (leg: JourneyLeg): number =>
  leg.stops[0].departureOffsetMinutes;

const getLegArrivalOffset = (leg: JourneyLeg): number =>
  leg.stops[leg.stops.length - 1].arrivalOffsetMinutes;

function App() {
  const initialSession = useMemo(() => loadStoredSession(), []);
  const initialScale = initialSession?.timeScale ?? 30;
  const initialSavedAt = initialSession
    ? new Date(initialSession.savedAt).getTime()
    : Date.now();
  const initialSimulatedNow = initialSession
    ? new Date(initialSession.simulatedNow).getTime() +
      (Date.now() - initialSavedAt) * initialScale
    : Date.now();

  const [status, setStatus] = useState<JourneyStatus>(
    initialSession?.status ?? "setup"
  );
  const [timeScale, setTimeScale] = useState<TimeScale>(initialScale);
  const [baseRealTime, setBaseRealTime] = useState(() => Date.now());
  const [baseSimulatedTime, setBaseSimulatedTime] = useState(
    () => initialSimulatedNow
  );
  const [now, setNow] = useState(() => new Date(initialSimulatedNow));
  const [journeyStart, setJourneyStart] = useState<Date | null>(() =>
    initialSession?.journeyStart
      ? new Date(initialSession.journeyStart)
      : null
  );
  const [confirmedLegIndex, setConfirmedLegIndex] = useState<number | null>(
    initialSession?.confirmedLegIndex ?? null
  );
  const askedLegRef = useRef<Set<number>>(
    new Set(initialSession?.askedLegIndexes ?? [])
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      const realElapsed = Date.now() - baseRealTime;
      setNow(new Date(baseSimulatedTime + realElapsed * timeScale));
    }, 200);

    return () => window.clearInterval(timer);
  }, [baseRealTime, baseSimulatedTime, timeScale]);

  useEffect(() => {
    const session: StoredSession = {
      journeyStart: journeyStart?.toISOString() ?? null,
      simulatedNow: now.toISOString(),
      savedAt: new Date().toISOString(),
      timeScale,
      status,
      confirmedLegIndex,
      askedLegIndexes: [...askedLegRef.current],
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }, [confirmedLegIndex, journeyStart, now, status, timeScale]);

  const changeScale = (nextScale: TimeScale) => {
    setBaseSimulatedTime(now.getTime());
    setBaseRealTime(Date.now());
    setTimeScale(nextScale);
  };

  const reset = () => {
    const resetTime = new Date();
    setNow(resetTime);
    setBaseSimulatedTime(resetTime.getTime());
    setBaseRealTime(Date.now());
    setJourneyStart(null);
    setStatus("setup");
    setConfirmedLegIndex(null);
    askedLegRef.current = new Set();
    localStorage.removeItem(STORAGE_KEY);
  };

  const startJourney = () => {
    const start = addMinutes(now, 0.15);
    setJourneyStart(start);
    setStatus("waiting");
    setConfirmedLegIndex(null);
    askedLegRef.current = new Set();
  };

  const elapsedMinutes = journeyStart
    ? diffMinutes(now, journeyStart)
    : Number.NEGATIVE_INFINITY;

  const activeSegment = useMemo(
    () => findActiveSegment(elapsedMinutes, mockJourney.legs),
    [elapsedMinutes]
  );

  const activeLegIndex = activeSegment?.legIndex ?? confirmedLegIndex ?? 0;
  const activeLeg = mockJourney.legs[activeLegIndex];
  const nextLeg = mockJourney.legs[activeLegIndex + 1];

  useEffect(() => {
    if (!journeyStart || status === "setup" || status === "missed") {
      return;
    }

    const finalLeg = mockJourney.legs[mockJourney.legs.length - 1];
    if (elapsedMinutes >= getLegArrivalOffset(finalLeg)) {
      setStatus("completed");
      return;
    }

    for (
      let legIndex = 0;
      legIndex < mockJourney.legs.length;
      legIndex += 1
    ) {
      const leg = mockJourney.legs[legIndex];
      const departureOffset = getLegDepartureOffset(leg);
      const timeUntilDeparture = departureOffset - elapsedMinutes;

      if (
        timeUntilDeparture <= 0 &&
        timeUntilDeparture > -1 &&
        !askedLegRef.current.has(legIndex)
      ) {
        askedLegRef.current.add(legIndex);
        setConfirmedLegIndex(legIndex);
        setStatus("confirming");
        return;
      }
    }

    if (status === "confirming" || status === "completed") {
      return;
    }

    const currentLegIndex =
      activeSegment?.legIndex ?? confirmedLegIndex ?? activeLegIndex;
    const currentLeg = mockJourney.legs[currentLegIndex];
    const currentNextLeg = mockJourney.legs[currentLegIndex + 1];

    if (currentNextLeg) {
      const transferArrivalOffset = getLegArrivalOffset(currentLeg);
      const minutesUntilTransfer = transferArrivalOffset - elapsedMinutes;

      if (
        minutesUntilTransfer <= TRANSFER_ALERT_MINUTES &&
        minutesUntilTransfer >= 0
      ) {
        setStatus("transfer-alert");
        return;
      }

      if (
        elapsedMinutes > transferArrivalOffset &&
        elapsedMinutes < getLegDepartureOffset(currentNextLeg)
      ) {
        setStatus("transfer-waiting");
        return;
      }
    }

    if (activeSegment) {
      setStatus("riding");
    }
  }, [
    activeLegIndex,
    activeSegment,
    confirmedLegIndex,
    elapsedMinutes,
    journeyStart,
    status,
  ]);

  const answerBoarding = (didBoard: boolean) => {
    if (!didBoard) {
      setStatus("missed");
      return;
    }

    setStatus("riding");
  };

  const skipToNextEvent = () => {
    if (!journeyStart) return;

    const futureOffsets = mockJourney.legs.flatMap((leg, index) => {
      const offsets = [
        getLegDepartureOffset(leg),
        getLegArrivalOffset(leg) - TRANSFER_ALERT_MINUTES,
        getLegArrivalOffset(leg),
      ];

      if (index === mockJourney.legs.length - 1) {
        offsets.push(getLegArrivalOffset(leg));
      }

      return offsets;
    });

    const nextOffset = futureOffsets
      .filter((offset) => offset > elapsedMinutes + 0.05)
      .sort((a, b) => a - b)[0];

    if (nextOffset === undefined) return;

    const nextTime = addMinutes(journeyStart, nextOffset + 0.02);
    setNow(nextTime);
    setBaseSimulatedTime(nextTime.getTime());
    setBaseRealTime(Date.now());
  };

  return (
    <main className="app-shell">
      <section className="phone-panel">
        <header className="app-header">
          <div>
            <p className="eyebrow">TRAIN JOURNEY HUD</p>
            <h1>乗車中モック</h1>
          </div>
          <div className="header-chips">
            <span className="status-chip">{status}</span>
            <span className="offline-chip">
              {navigator.onLine ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
        </header>

        <section className="route-card">
          <div>
            <span className="route-label">固定サンプル経路</span>
            <strong>{mockJourney.title}</strong>
          </div>
          <div className="route-summary">
            {mockJourney.legs.map((leg, index) => (
              <span key={leg.id}>
                {index > 0 && " → "}
                {leg.lineName}
              </span>
            ))}
          </div>
        </section>

        <section className="clock-card">
          <div>
            <span>シミュレーション時刻</span>
            <strong>{formatTime(now)}</strong>
          </div>
          <div>
            <span>速度</span>
            <strong>{timeScale}倍</strong>
          </div>
        </section>

        <section className="controls">
          {status === "setup" && (
            <button className="primary-button" onClick={startJourney}>
              この経路をセット
            </button>
          )}

          {status !== "setup" && (
            <>
              <button className="secondary-button" onClick={skipToNextEvent}>
                次のイベントへ
              </button>
              <button className="ghost-button" onClick={reset}>
                リセット
              </button>
            </>
          )}
        </section>

        <section className="speed-panel">
          <span>時刻の進行速度</span>
          <div className="speed-buttons">
            {([1, 10, 30, 60] as TimeScale[]).map((scale) => (
              <button
                key={scale}
                className={timeScale === scale ? "selected" : ""}
                onClick={() => changeScale(scale)}
              >
                ×{scale}
              </button>
            ))}
          </div>
        </section>

        <section className="timeline">
          {mockJourney.legs.map((leg, index) => (
            <article
              key={leg.id}
              className={`timeline-leg ${
                index === activeLegIndex ? "active" : ""
              }`}
            >
              <span className="leg-number">{index + 1}</span>
              <div>
                <strong>{leg.lineName}</strong>
                <p>
                  {leg.stops[0].name} →{" "}
                  {leg.stops[leg.stops.length - 1].name}
                </p>
                <small>乗車番線：{leg.departurePlatform}番線</small>
              </div>
            </article>
          ))}
        </section>
      </section>

      <section className="hud-column">
        <div className="hud-title">Even G2想定表示</div>

        <div className="hud-screen">
          {status === "setup" && (
            <HudMessage
              title="経路をセット"
              body="左のボタンから開始してください"
            />
          )}

          {status === "waiting" && journeyStart && (
            <HudMessage
              title={`${formatTime(
                addMinutes(
                  journeyStart,
                  mockJourney.legs[0].stops[0].departureOffsetMinutes
                )
              )} 発`}
              body={`${mockJourney.legs[0].lineName} ${mockJourney.legs[0].destination}方面`}
            />
          )}

          {status === "confirming" && confirmedLegIndex !== null && (
            <div className="boarding-dialog">
              <span className="pixel-train">▰▰▰</span>
              <h2>乗れた？</h2>
              <p>
                {mockJourney.legs[confirmedLegIndex].lineName}
                <br />
                {mockJourney.legs[confirmedLegIndex].destination}方面
              </p>
              <div className="hud-actions">
                <button onClick={() => answerBoarding(true)}>はい</button>
                <button onClick={() => answerBoarding(false)}>いいえ</button>
              </div>
            </div>
          )}

          {status === "riding" && activeSegment && (
            <TravelHud
              leg={mockJourney.legs[activeSegment.legIndex]}
              from={activeSegment.from}
              to={activeSegment.to}
              progress={activeSegment.progress}
              minutesRemaining={Math.max(
                0,
                activeSegment.to.arrivalOffsetMinutes - elapsedMinutes
              )}
            />
          )}

          {status === "transfer-alert" && nextLeg && (
            <div className="transfer-hud">
              <p className="warning-label">NEXT TRANSFER</p>
              <h2>次の駅で降りる</h2>
              <strong>
                {activeLeg.stops[activeLeg.stops.length - 1].name}
              </strong>
              <div className="transfer-arrow">↓</div>
              <p>{nextLeg.lineName}</p>
              <div className="platform-number">
                {nextLeg.departurePlatform}
                <small>番線へ</small>
              </div>
            </div>
          )}

          {status === "transfer-waiting" && nextLeg && (
            <div className="transfer-hud">
              <p className="warning-label">TRANSFER</p>
              <h2>{nextLeg.lineName}</h2>
              <p>{nextLeg.destination}方面</p>
              <div className="platform-number">
                {nextLeg.departurePlatform}
                <small>番線</small>
              </div>
              <p>発車時刻に乗車確認します</p>
            </div>
          )}

          {status === "missed" && (
            <HudMessage
              title="乗れなかった"
              body="初版ではリセットして再実行してください"
            />
          )}

          {status === "completed" && (
            <HudMessage
              title={`${mockJourney.destination} 到着`}
              body="おつかれさまでした"
            />
          )}
        </div>

        <p className="hud-note">
          GPSは使わず、設定した時刻表と現在時刻だけで表示を進めます。
        </p>
      </section>
    </main>
  );
}

function HudMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="hud-message">
      <span className="pixel-train">▰▰▰</span>
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}

function TravelHud({
  leg,
  from,
  to,
  progress,
  minutesRemaining,
}: {
  leg: JourneyLeg;
  from: StationStop;
  to: StationStop;
  progress: number;
  minutesRemaining: number;
}) {
  const position = Math.round(progress * 18);
  const rail = Array.from({ length: 19 }, (_, index) =>
    index === position ? "▰" : "━"
  ).join("");

  return (
    <div className="travel-hud">
      <p className="line-name">
        {leg.lineName}｜{leg.destination}方面
      </p>
      <div className="pixel-scene">
        <div className="clouds">·　　✦　　　　·</div>
        <pre>{rail}</pre>
        <div className="station-row">
          <span>● {from.name}</span>
          <span>{to.name} ●</span>
        </div>
      </div>
      <h2>次は {to.name}</h2>
      <p>約{Math.max(1, Math.ceil(minutesRemaining))}分</p>
    </div>
  );
}

export default App;
