"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { world, V } from "./world";
import { Sight } from "./page";
import { knives, type Options, type Result, colors } from "./config";
import type { Room } from "./room";
const patterns = [
  [
    0, 0, 1, -1, -2, -2, 1, 3, 5, 7, 6, 4, 1, -2, -5, -8, -9, -7, -4, 0, 4, 7,
    8, 6, 3, 0, -4, -6, -3, 0,
  ],
  [0, -1, 1, 3, 1, -2, -3, 1, 4, 2, 0, -1],
];
export default function Game({
  options: o,
  room,
  reward,
  exit,
}: {
  options: Options;
  room: Room | null;
  reward: (r: Result) => void;
  exit: () => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    begin = useRef(() => {}),
    [paused, pause] = useState(false),
    [end, finish] = useState(""),
    [error, fail] = useState("");
  useEffect(() => {
    const el = root.current!;
    let w: ReturnType<typeof world>;
    try {
      w = world(o);
    } catch {
      fail(
        "WebGL 2 is unavailable. Enable hardware acceleration and try again.",
      );
      return;
    }
    const {
        renderer,
        scene,
        camera,
        view,
        hands,
        actor,
        free,
        walls,
        weapon,
        guns,
        flashes,
        hinge,
      } = w,
      canvas = renderer.domElement;
    el.prepend(canvas);
    const hud = (s: string) => el.querySelector<HTMLElement>("." + s)!;
    const controller = new AbortController(),
      signal = controller.signal,
      keys = new Set<string>(),
      ray = new T.Raycaster();
    let audio: AudioContext | undefined;
    function sound(freq: number, len = 0.1, gain = 0.15, noise = false) {
      if (!audio || !o.volume) return;
      const a = audio,
        t = a.currentTime,
        g = a.createGain();
      g.gain.setValueAtTime((gain * o.volume) / 100, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      g.connect(a.destination);
      if (noise) {
        const b = a.createBuffer(
            1,
            Math.floor(a.sampleRate * len),
            a.sampleRate,
          ),
          d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = a.createBufferSource();
        s.buffer = b;
        s.connect(g);
        s.start();
      } else {
        const s = a.createOscillator();
        s.frequency.setValueAtTime(freq, t);
        s.frequency.exponentialRampToValueAtTime(freq * 0.35, t + len);
        s.connect(g);
        s.start();
        s.stop(t + len);
      }
    }
    const pos = new V(0, 0, 17),
      vel = new V(),
      aim = new V(),
      bots = !room,
      me = room?.id || "self";
    let yaw = 0,
      pitch = 0,
      kick = 0,
      side = 0,
      step = 0,
      gun = 0,
      shots = 0,
      hp = 100,
      kills = 0,
      deaths = 0,
      clock = 0,
      dead = 0,
      stopped = false,
      done = false,
      fire = false,
      locked = false,
      drag = false,
      hop = 0,
      land = -1,
      jump = -1,
      until = 0,
      inspect = -2,
      reload = 0,
      last = -1,
      draw = 0,
      hit = -1,
      hurt = -1,
      feed = "",
      note = 0,
      sent = 0,
      frame = 0,
      walking = 0;
    const ammo = [30, 12],
      max = [30, 12];
    function spawn() {
      let v = new V();
      do v.set(Math.random() * 39 - 19.5, 0, Math.random() * 39 - 19.5);
      while (!free(v.x, v.z, 1) || v.distanceTo(pos) < 8);
      return v;
    }
    if (room && !room.host) {
      pos.copy(spawn());
      yaw = Math.atan2(pos.x, pos.z);
    }
    function make(id: string, name: string) {
      const obj = actor(),
        p = spawn();
      obj.a.position.copy(p);
      return {
        ...obj,
        id,
        name,
        p,
        hp: 100,
        k: 0,
        d: 0,
        next: clock + 2,
        down: 0,
        angle: Math.random() * 6,
        turn: 0,
        flashEnd: 0,
        skin: -1,
      };
    }
    const others = new Map<string, ReturnType<typeof make>>();
    if (bots)
      ["Echo", "Mako", "Pike", "Flint", "Rio"].forEach((n, i) => {
        const a = make(n, n);
        if (i === 0) a.p.set(0, 0, 6);
        others.set(n, a);
      });
    const message = (s: string) => {
      feed = s;
      note = clock + 1.3;
    };
    function stop() {
      stopped = true;
      fire = false;
      keys.clear();
      pause(true);
    }
    function start() {
      if (done) return;
      audio ??= new AudioContext();
      void audio.resume();
      stopped = false;
      pause(false);
      try {
        canvas.requestPointerLock?.()?.catch(() => {
          if (!locked) message("Drag to look • Click to shoot");
        });
      } catch {
        message("Drag to look • Click to shoot");
      }
    }
    begin.current = start;
    function win(name: string) {
      if (done) return;
      done = true;
      document.exitPointerLock?.();
      reward({ name: o.name, kills, deaths, arena: o.arena });
      finish(`${name} wins!`);
    }
    function credit(name: string) {
      kills++;
      message(`Eliminated ${name}  +25`);
      sound(1320, 0.24);
      if (kills === 20) win(o.name);
    }
    function damage(n: number, id: string) {
      if (dead || done) return;
      hp -= n;
      hurt = clock + 0.21;
      sound(115, 0.18);
      if (hp <= 0) {
        hp = 0;
        deaths++;
        dead = clock + 2;
        fire = false;
        const a = others.get(id);
        if (a && bots) {
          a.k++;
          if (a.k >= 20) win(a.name);
        }
        room?.send({ type: "kill", target: id });
        message(`Eliminated by ${a?.name || "opponent"}`);
      }
    }
    if (room) {
      room.status = (s) => {
        if (s.includes("disconnected")) {
          done = true;
          document.exitPointerLock?.();
          fail(s);
        } else message(s);
      };
      room.receive = (p) => {
        if (done || p.id === me) return;
        let a = others.get(p.id);
        if (p.type === "state") {
          if (!a) {
            a = make(p.id, String(p.name).slice(0, 16));
            others.set(p.id, a);
          }
          a.p.set(p.x!, p.y!, p.z!);
          a.a.rotation.y = p.r!;
          a.k = p.k!;
          a.d = p.d!;
          a.down = p.damage ? clock + 0.3 : 0;
          if (a.skin !== p.skin) {
            a.skin = p.skin!;
            a.gun.material = new T.MeshStandardMaterial({
              color: colors[a.skin],
            });
          }
          a.gun.scale.z = p.gun === 2 ? 0.32 : p.gun === 1 ? 0.5 : 0.89;
          if (a.k >= 20) win(a.name);
        }
        if (p.type === "hit" && p.target === me) damage(p.damage!, p.id);
        if (p.type === "kill" && p.target === me) {
          credit(a?.name || "opponent");
          if (done) room.send({ type: "won", name: o.name });
        }
        if (p.type === "shot" && a) {
          a.flashEnd = clock + 0.06;
          sound(90, 0.13, 0.05);
        }
        if (p.type === "won") win(String(p.name));
        if (p.type === "leave" && a) {
          scene.remove(a.a);
          others.delete(p.id);
        }
      };
    }
    const marks: T.Mesh[] = [];
    const scar = new T.CircleGeometry(0.042, 7),
      scarmat = new T.MeshBasicMaterial({ color: 0x34271e });
    function load() {
      if (!reload && gun < 2 && ammo[gun] < max[gun]) {
        reload = clock + 1.45;
        inspect = -2;
        sound(550, 0.13, 0.13, true);
      }
    }
    function shoot() {
      if (clock < until || reload || dead || stopped) return;
      if (gun < 2 && !ammo[gun]) {
        load();
        return;
      }
      inspect = -2;
      until = clock + [0.097, 0.235, 0.48][gun];
      if (clock - last > 0.37) shots = 0;
      last = clock;
      room?.send({ type: "shot" });
      sound(gun === 2 ? 440 : 175, 0.2, 0.38);
      sound(100, 0.14, gun === 2 ? 0.14 : 0.54, true);
      camera.updateMatrixWorld();
      ray.setFromCamera(new T.Vector2(), camera);
      ray.far = gun === 2 ? 2.5 : 90;
      const alive = [...others.values()].filter((a) => !a.down);
      const h = ray.intersectObjects(
        [...walls, ...alive.map((a) => a.a)],
        true,
      )[0];
      if (h) {
        const a = alive.find((a) => a.a === h.object.parent);
        if (a) {
          const head = h.point.y - a.a.position.y > 1.47,
            n = gun === 2 ? 70 : head ? 100 : gun === 0 ? 34 : 42;
          hit = clock + 0.13;
          sound(780, 0.11);
          if (bots) {
            a.hp -= n;
            if (a.hp <= 0) {
              a.down = clock + 2;
              a.d++;
              credit(a.name);
            }
          } else room?.send({ type: "hit", target: a.id, damage: n });
        } else if (h.face) {
          const m = new T.Mesh(scar, scarmat);
          m.position.copy(h.point).addScaledVector(h.face.normal, 0.014);
          m.lookAt(m.position.clone().add(h.face.normal));
          scene.add(m);
          marks.push(m);
          if (marks.length > 90) scene.remove(marks.shift()!);
        }
      }
      if (gun < 2) {
        ammo[gun]--;
        shots++;
        kick = Math.min(shots, 10) * (gun ? 0.009 : 0.012);
        side = patterns[gun][shots - 1] * 0.008;
        if (!ammo[gun]) load();
      }
    }
    const resize = () => {
      renderer.setSize(innerWidth, innerHeight);
      for (const cam of [camera, view]) {
        cam.aspect = innerWidth / innerHeight;
        cam.updateProjectionMatrix();
      }
    };
    resize();
    window.addEventListener("resize", resize, { signal });
    document.addEventListener(
      "pointerlockchange",
      () => {
        if (document.pointerLockElement === canvas) locked = true;
        else if (locked && !done) {
          locked = false;
          stop();
        }
      },
      { signal },
    );
    window.addEventListener(
      "blur",
      () => {
        if (!done) stop();
      },
      { signal },
    );
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onmousedown = (e) => {
      if (stopped || done) return;
      drag = true;
      if (e.button === 0) {
        fire = true;
        shoot();
      }
      if (!locked) start();
    };
    window.addEventListener(
      "mouseup",
      () => {
        drag = false;
        fire = false;
      },
      { signal },
    );
    window.addEventListener(
      "mousemove",
      (e) => {
        if ((locked || drag) && !stopped && !dead) {
          yaw -= e.movementX * o.sensitivity * 0.000042;
          pitch = T.MathUtils.clamp(
            pitch - e.movementY * o.sensitivity * 0.000042,
            -1.42,
            1.42,
          );
        }
      },
      { signal },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (done) return;
        if (e.code === "Escape" && !locked) {
          stop();
          return;
        }
        if (stopped) return;
        e.preventDefault();
        keys.add(e.code);
        if (e.repeat || dead) return;
        if (e.code === "Space") jump = clock;
        if (e.code === "KeyR") load();
        if (e.code === "KeyF" && !reload) inspect = clock;
        if (["Digit1", "Digit2", "Digit3"].includes(e.code)) {
          gun = +e.code.slice(-1) - 1;
          draw = clock;
          reload = kick = side = shots = 0;
          until = clock + 0.27;
          inspect = -2;
          sound(350, 0.17, 0.16, true);
        }
      },
      { signal },
    );
    window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
    const key = (k: string) => Number(keys.has("Key" + k));
    function move(dt: number) {
      if (dead) {
        if (clock < dead) return;
        pos.copy(spawn());
        vel.set(0, 0, 0);
        hp = 100;
        dead = reload = hop = 0;
        ammo.splice(0, 2, ...max);
        yaw = Math.atan2(pos.x, pos.z);
        pitch = 0;
        draw = clock;
      }
      if (!pos.y && clock - jump < 0.115) {
        hop = clock - land < 0.115 ? Math.min(6, hop + 1) : 0;
        vel.y = 6.2;
        jump = -1;
        sound(230, 0.08);
      }
      if (!pos.y && clock - land > 0.115) hop = 0;
      const dir = new V(key("D") - key("A"), 0, key("S") - key("W"))
        .normalize()
        .applyAxisAngle(new V(0, 1, 0), yaw)
        .multiplyScalar((gun === 2 ? 7.4 : 6) + hop * 1.22);
      const f = Math.min(1, dt * (pos.y ? 5 : 20));
      vel.x += (dir.x - vel.x) * f;
      vel.z += (dir.z - vel.z) * f;
      walking += Math.hypot(vel.x, vel.z) * dt * 1.85;
      const prev = pos.y;
      vel.y -= 18 * dt;
      pos.y = Math.max(0, pos.y + vel.y * dt);
      if (!pos.y) {
        vel.y = 0;
        if (prev) {
          land = clock;
          sound(80, 0.12);
        }
      }
      for (const k of ["x", "z"] as const) {
        const v = pos[k];
        pos[k] += vel[k] * dt;
        if (!free(pos.x, pos.z)) pos[k] = v;
      }
    }
    function enemies(dt: number) {
      for (const a of others.values()) {
        if (a.down && a.down < clock) {
          a.down = 0;
          a.hp = 100;
          if (bots) {
            a.p.copy(spawn());
            a.next = clock + 1.5;
          }
        }
        a.a.visible = !a.down;
        if (a.down) continue;
        if (bots) {
          const d = pos.distanceTo(a.p),
            ang = Math.atan2(pos.x - a.p.x, pos.z - a.p.z);
          if (clock > a.turn) {
            a.turn = clock + 1.3;
            a.angle = ang + (d < 7 ? 1.6 : Math.random() * 1.4 - 0.7);
          }
          const x = a.p.x + Math.sin(a.angle) * dt * 2.1,
            z = a.p.z + Math.cos(a.angle) * dt * 2.1;
          if (free(x, z, 0.62)) a.p.set(x, 0, z);
          else a.angle += 1.5;
          a.a.rotation.y = ang;
          if (!dead && a.next < clock && d < 24) {
            a.next = clock + 0.6 + Math.random() * 0.52;
            const from = a.p.clone().add(new V(0, 1.38, 0));
            aim
              .copy(pos)
              .add(new V(0, 1.45, 0))
              .sub(from);
            ray.set(from, aim.normalize());
            ray.far = d;
            if (!ray.intersectObjects(walls, false).length) {
              a.flashEnd = clock + 0.075;
              sound(126, 0.15, 0.11, true);
              if (Math.random() < 0.5 - d * 0.011) damage(14, a.id);
            }
          }
        }
        a.flash.visible = a.flashEnd > clock;
        a.a.position.copy(a.p);
        a.legs.forEach(
          (l, i) => (l.rotation.x = Math.sin(clock * 9 + i * Math.PI) * 0.42),
        );
        a.a.updateMatrixWorld();
      }
    }
    let then = performance.now();
    function tick(t: number) {
      if (done) return;
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.045, (t - then) / 1000);
      then = t;
      if (stopped && bots) return;
      clock += dt;
      move(dt);
      enemies(dt);
      if (reload && reload <= clock) {
        reload = 0;
        ammo[gun] = max[gun];
        sound(600, 0.14, 0.13, true);
      }
      if (clock - last > (gun ? 0.25 : 0.14)) {
        kick *= Math.exp(-dt * 11);
        side *= Math.exp(-dt * 11);
      }
      camera.position.copy(pos);
      camera.position.y += dead ? 0.55 : 1.62;
      camera.rotation.set(pitch + kick, yaw - side, 0, "YXZ");
      if (fire) shoot();
      const age = clock - last,
        recoil = Math.max(0, 1 - age / 0.12),
        swing = gun === 2 ? Math.sin(Math.min(Math.PI, age * 8)) : 0,
        look = Math.min(1, clock - inspect),
        check = Math.sin(Math.PI * look),
        drop = Math.max(0, 1 - (clock - draw) * 4),
        dip = reload ? Math.sin((Math.PI * (reload - clock)) / 1.45) : 0,
        bob = Math.min(0.015, Math.hypot(vel.x, vel.z) * 0.002);
      guns.forEach((g, i) => (g.visible = i === gun));
      flashes.forEach((f) => (f.visible = age < 0.053));
      weapon.position.set(
        0.237 + bob * Math.cos(walking) - swing * 0.24,
        -0.305 +
          Math.sin(walking * 2) * bob -
          dip * 0.23 -
          drop * 0.5 +
          check * 0.18 +
          Math.sin(clock * 2) * 0.004,
        -0.46 + recoil * 0.034 - swing * 0.18,
      );
      weapon.rotation.set(
        0.035 +
          recoil * 0.066 +
          check * 0.35 +
          (gun === 2 ? 0.42 : 0) -
          swing * 0.91,
        -0.105 + check * 0.95 + swing * 1.4,
        dip * 0.9 + check * 0.5 - 0.065,
      );
      guns[2].rotation.x = look * Math.PI * 2;
      hinge.rotation.x = o.knife === 0 ? look * Math.PI * 4 : 0;
      if (room && clock > sent) {
        sent = clock + 0.045;
        room.send({
          type: "state",
          x: pos.x,
          y: pos.y,
          z: pos.z,
          r: yaw + Math.PI,
          k: kills,
          d: deaths,
          name: o.name,
          damage: dead,
          skin: o.skin,
          gun,
        });
      }
      hud("hp").textContent = `+  ${hp}`;
      hud("ammo").textContent =
        gun === 2
          ? knives[o.knife]
          : `${gun ? "Kestrel" : "Viper"}   ${ammo[gun]} / ∞`;
      hud("score").textContent =
        `${room ? room.code : "FFA"}   •   ${kills} / 20`;
      hud("note").textContent = dead
        ? `Respawning • ${Math.ceil(dead - clock)}`
        : reload
          ? "Reloading"
          : clock < note
            ? feed
            : hop
              ? `Hop ×${hop}`
              : clock < 5
                ? "WASD Move   •   Space Jump   •   1 / 2 / 3 Weapons   •   Esc Menu"
                : "";
      hud("hit").hidden = hit < clock;
      hud("hurt").hidden = hurt < clock;
      hud("board").hidden = !keys.has("Tab");
      if (keys.has("Tab"))
        hud("board").textContent = [
          { name: o.name, k: kills, d: deaths },
          ...others.values(),
        ]
          .sort((a, b) => b.k - a.k)
          .map((a) => `${a.name}    ${a.k} / ${a.d}`)
          .join("\n");
      renderer.clear();
      renderer.render(scene, camera);
      renderer.clearDepth();
      if (!dead) renderer.render(hands, view);
    }
    start();
    frame = requestAnimationFrame(tick);
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      document.exitPointerLock?.();
      audio?.close();
      scar.dispose();
      scarmat.dispose();
      w.dispose();
    };
  }, []);
  return (
    <div ref={root} className="game">
      <div className="hud">
        <Sight o={o} />
        <div className="hp" />
        <div className="ammo" />
        <div className="score" />
        <div className="note" />
        <div className="hit">×</div>
        <div className="hurt" />
        <div className="board" />
      </div>
      {(paused || end || error) && (
        <div className="shade">
          <div className="modal">
            <h2>{end || error || (room ? "Match menu" : "Paused")}</h2>
            {!error && !end && (
              <>
                <p>
                  WASD move · Left click fire · R reload · F inspect · Tab
                  scores · 1 / 2 / 3 weapons
                </p>
                <p>
                  Tap Space within 115 ms of landing to build speed. Hold fire
                  for a repeatable spray.
                </p>
                <button className="primary" onClick={() => begin.current()}>
                  Resume
                </button>
              </>
            )}
            {end && <p>Match complete • Credits added to your balance.</p>}
            <button className="secondary" onClick={exit}>
              Back to lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
