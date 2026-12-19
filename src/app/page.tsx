"use client";
import { useRef, useEffect, useState } from "react";
import {
  Play,
  Layers3,
  ShoppingBag,
  Crosshair,
  Settings,
  ChevronDown,
  Plus,
  LogIn,
  Users,
  Target,
  Keyboard,
  Maximize,
  Volume2,
  VolumeX,
  X,
  Trophy,
  Copy,
  Check,
  MapPin,
  Minimize,
  ChevronRight,
  Swords,
} from "lucide-react";
import {
  arenas,
  images,
  initial,
  knives,
  skins,
  colors,
  controls,
  hosted,
  type Result,
} from "./config";
import { Room } from "./room";
import Game from "./game";
export function Sight({ o }: { o: typeof initial }) {
  return (
    <div className="sight">
      {[0, 90, 180, 270].map((r) => (
        <i
          key={r}
          style={{
            transform: `rotate(${r}deg) translateX(${o.gap}px)`,
            width: o.size,
            height: o.width,
            background: o.color,
            top: -o.width / 2,
          }}
        />
      ))}
      {o.dot && <b style={{ background: o.color }} />}
    </div>
  );
}
function Coin() {
  return <span className="coin">S</span>;
}
export default function Page() {
  const [o, set] = useState(initial),
    [panel, show] = useState(""),
    [ready, load] = useState(false),
    [full, expand] = useState(false),
    [playing, play] = useState(false),
    [code, input] = useState(""),
    [status, msg] = useState(""),
    [records, rows] = useState<Result[]>([]),
    [copied, copy] = useState(false);
  const room = useRef<Room | null>(null);
  const update = (v: Partial<typeof o>) => set((old) => ({ ...old, ...v }));
  function close() {
    room.current?.close();
    room.current = null;
    show("");
    input("");
    msg("");
    copy(false);
  }
  useEffect(() => {
    try {
      set({ ...initial, ...JSON.parse(localStorage.strike || "{}") });
    } catch {}
    load(true);
    const resize = () => expand(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);
  useEffect(() => {
    if (ready) localStorage.strike = JSON.stringify(o);
  }, [ready, o]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !playing) close();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [playing]);
  function connect(host: boolean) {
    room.current?.close();
    const key = host
      ? Math.random().toString(36).slice(2, 8).toUpperCase()
      : code;
    input(key);
    msg("Connecting…");
    show(host ? "Host room" : "Join room");
    room.current = new Room(
      key,
      host,
      msg,
      (a) => {
        update({ arena: a });
        show("");
        play(true);
      },
      o.arena,
    );
  }
  function ranking() {
    show("Match records");
    rows(JSON.parse(localStorage.matches || "[]"));
    if (hosted)
      fetch("/api/records")
        .then((r) => r.json())
        .then(rows)
        .catch(() => {});
  }
  function reward(m: Result) {
    update({ coins: o.coins + m.kills * 25 });
    localStorage.matches = JSON.stringify(
      [m, ...JSON.parse(localStorage.matches || "[]")].slice(0, 10),
    );
    if (hosted)
      fetch("/api/records", { method: "POST", body: JSON.stringify(m) }).catch(
        () => {},
      );
  }
  const slider = (
    key: "gap" | "width" | "size" | "volume" | "sensitivity",
    label: string,
    min: number,
    max: number,
  ) => (
    <label>
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={o[key]}
        onChange={(e) => update({ [key]: +e.target.value })}
      />
      <strong>{o[key]}</strong>
    </label>
  );
  if (playing)
    return (
      <Game
        options={o}
        room={room.current}
        reward={reward}
        exit={() => {
          close();
          play(false);
        }}
      />
    );
  return (
    <main>
      <header>
        <div className="brand">
          <em>
            <i />
            <i />
            <i />
          </em>
          STRIKE
        </div>
        <nav>
          {["Play", "Loadout", "Store", "Crosshair"].map((n, i) => {
            const Icon = [Swords, Layers3, ShoppingBag, Crosshair][i];
            return (
              <button
                key={n}
                className={!i ? "active" : ""}
                onClick={() => (i ? show(n) : close())}
              >
                <Icon />
                {n}
              </button>
            );
          })}
        </nav>
        <div className="user">
          <button onClick={() => show("Store")}>
            <Coin />
            {o.coins.toLocaleString("en-US")}
          </button>
          <span />
          <button onClick={() => show("Settings")}>
            <img src="avatar.jpg" alt="Profile" />
            <b>{o.name}</b>
          </button>
          <button title="Settings" onClick={() => show("Settings")}>
            <Settings />
          </button>
        </div>
      </header>
      <section className="hero">
        <article>
          <div className="eyebrow">
            <b /> GAME MODE
          </div>
          <h1>Deathmatch</h1>
          <div className="details">
            <Users />
            Free-for-all <i />
            <Target />
            First to 20 kills
          </div>
          <button
            className="map"
            onClick={() => show("Select map")}
            style={{
              backgroundImage: `linear-gradient(90deg,#10161cee 2%,#10161c66 60%,#10161c33),url(${images[o.arena]})`,
            }}
          >
            <div>
              <small>
                <MapPin /> MAP
              </small>
              {arenas[o.arena]}
            </div>
            <ChevronDown />
          </button>
          <button className="primary start" onClick={() => play(true)}>
            <Play fill="currentColor" />
            Play now
            <i />
          </button>
          <div className="pair">
            <button onClick={() => connect(true)}>
              <Plus />
              Host room
            </button>
            <button onClick={() => show("Join room")}>
              <LogIn />
              Join room
            </button>
          </div>
        </article>
      </section>
      <footer>
        <div className="online">
          <i />
          System online
        </div>
        <span />
        v1.0.0
        <div className="tools">
          <button onClick={ranking} title="Match records">
            <Trophy />
          </button>
          <button onClick={() => show("Controls")}>
            <Keyboard />
            Controls
          </button>
          <span />
          <button
            title="Sound"
            onClick={() => update({ volume: o.volume ? 0 : 55 })}
          >
            {o.volume ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            title="Fullscreen"
            onClick={() =>
              full
                ? document.exitFullscreen()
                : document.documentElement
                    .requestFullscreen?.()
                    .catch(() => show("Settings"))
            }
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </footer>
      {panel && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section className="modal">
            <div className="row">
              <h2>{panel}</h2>
              <button onClick={close} title="Close">
                <X />
              </button>
            </div>
            {panel === "Settings" && (
              <>
                <label>
                  Player name
                  <input
                    maxLength={16}
                    value={o.name}
                    onChange={(e) => update({ name: e.target.value })}
                    onBlur={() => {
                      if (!o.name.trim()) update({ name: "Rookie" });
                    }}
                  />
                </label>
                {slider("sensitivity", "Sensitivity", 5, 100)}
                {slider("volume", "Volume", 0, 100)}
              </>
            )}
            {panel === "Controls" &&
              controls.map(([k, v]) => (
                <label key={k}>
                  <kbd>{k}</kbd>
                  {v}
                </label>
              ))}
            {panel === "Select map" &&
              arenas.map((n, i) => (
                <button
                  key={n}
                  className="map"
                  style={{
                    backgroundImage: `linear-gradient(90deg,#111c,transparent),url(${images[i]})`,
                  }}
                  onClick={() => {
                    update({ arena: i });
                    close();
                  }}
                >
                  {n}
                  {o.arena === i ? <Check /> : <ChevronRight />}
                </button>
              ))}
            {panel === "Crosshair" && (
              <>
                <div className="preview">
                  <Sight o={o} />
                </div>
                {slider("size", "Length", 1, 22)}
                {slider("width", "Thickness", 1, 7)}
                {slider("gap", "Gap", 0, 16)}
                <label>
                  Center dot
                  <input
                    type="checkbox"
                    checked={o.dot}
                    onChange={() => update({ dot: !o.dot })}
                  />
                </label>
                <label>
                  Color
                  <input
                    type="color"
                    value={o.color}
                    onChange={(e) => update({ color: e.target.value })}
                  />
                </label>
                <button
                  className="secondary"
                  onClick={() =>
                    update({
                      size: 7,
                      width: 2,
                      gap: 4,
                      dot: false,
                      color: initial.color,
                    })
                  }
                >
                  Restore defaults
                </button>
              </>
            )}
            {panel === "Loadout" && (
              <>
                <p>01　Viper rifle　 /　 02　Kestrel pistol</p>
                <small>03　Melee weapon</small>
                <div className="grid">
                  {knives.map((n, i) => (
                    <button
                      className={o.knife === i ? "selected" : ""}
                      key={n}
                      onClick={() => update({ knife: i })}
                    >
                      <svg viewBox="0 0 120 40" width="100">
                        <path
                          fill={colors[o.skin]}
                          d={
                            [
                              "M5 19L61 15L114 17L114 26L61 24Z M62 28H114V32H62Z",
                              "M5 36Q13 3 80 12L109 9L110 23Q32 11 5 36",
                              "M8 37Q6 0 58 9L108 19L107 30Q24 2 8 37",
                              "M5 8L24 14H68V9H73V16H114V25H73V32H68V27H33Q14 26 5 8",
                            ][i]
                          }
                        />
                        {(i === 1 || i === 2) && (
                          <circle
                            cx="108"
                            cy={i === 1 ? 15 : 24}
                            r="8"
                            stroke="white"
                            fill="#111"
                            strokeWidth="3"
                          />
                        )}
                      </svg>
                      {n}
                    </button>
                  ))}
                </div>
                <button className="secondary" onClick={() => show("Store")}>
                  Weapon finish • {skins[o.skin]}
                </button>
              </>
            )}
            {panel === "Store" && (
              <>
                <p>
                  <Coin /> {o.coins}　 •　 Earn 25 credits per kill in completed
                  matches.
                </p>
                {skins.map((n, i) => {
                  const owned = o.owned.includes(i),
                    cost = 250 + i * 100;
                  return (
                    <button
                      key={n}
                      disabled={!owned && cost > o.coins}
                      className={"item " + (o.skin === i ? "selected" : "")}
                      onClick={() =>
                        update(
                          owned
                            ? { skin: i }
                            : {
                                skin: i,
                                coins: o.coins - cost,
                                owned: [...o.owned, i],
                              },
                        )
                      }
                    >
                      <i
                        style={{
                          background: `repeating-linear-gradient(125deg,${colors[i]},#222 30px,${colors[i]} 35px)`,
                        }}
                      />
                      {n}
                      <b>
                        {o.skin === i
                          ? "Equipped"
                          : owned
                            ? "Equip"
                            : `Buy • ${cost}`}
                      </b>
                    </button>
                  );
                })}
              </>
            )}
            {panel === "Host room" && (
              <>
                <p>Share this code with friends • {arenas[o.arena]}</p>
                <button
                  className="secondary"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(code)
                      .then(() => copy(true))
                      .catch(() => {})
                  }
                >
                  {code}
                  {copied ? <Check /> : <Copy />}
                </button>
                <p>{status}</p>
                <button
                  className="primary"
                  disabled={!status.includes("players connected")}
                  onClick={() => room.current?.start()}
                >
                  Start match
                </button>
              </>
            )}
            {panel === "Join room" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  connect(false);
                }}
              >
                <input
                  placeholder="Room code"
                  autoFocus
                  maxLength={6}
                  value={code}
                  onChange={(e) =>
                    input(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                    )
                  }
                />
                <p>{status}</p>
                <button className="primary" disabled={code.length !== 6}>
                  Join room
                </button>
              </form>
            )}
            {panel === "Match records" && (
              <>
                <p>
                  {hosted ? "Top matches" : "Recent matches"} • Kills / Deaths
                </p>
                {records.length ? (
                  records.map((m, i) => (
                    <label key={i}>
                      {m.name} · {arenas[m.arena]}
                      <b>
                        {m.kills} / {m.deaths}
                      </b>
                    </label>
                  ))
                ) : (
                  <p>Finish a match to post a score.</p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
