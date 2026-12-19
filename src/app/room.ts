import type { Peer, DataConnection } from "peerjs";
export type Packet = {
  id: string;
  type: string;
  name?: string;
  x?: number;
  y?: number;
  z?: number;
  r?: number;
  k?: number;
  d?: number;
  target?: string;
  damage?: number;
  arena?: number;
  skin?: number;
  gun?: number;
};
export class Room {
  peer?: Peer;
  connections = new Set<DataConnection>();
  id = crypto.randomUUID();
  closed = false;
  started = false;
  receive = (p: Packet) => {};
  constructor(
    public code: string,
    public host: boolean,
    public status: (s: string) => void,
    public begin: (a: number) => void,
    public arena: number,
  ) {
    this.open().catch(() => status("Connection failed. Please retry."));
  }
  async open() {
    const { Peer } = await import("peerjs");
    if (this.closed) return;
    const id = "strike-ffa-v1-" + this.code;
    const peer = (this.peer = new Peer(this.host ? id : this.id));
    this.id = peer.id || this.id;
    const fail = () => {
      if (!this.closed)
        this.status("Room unavailable. Check your connection or code.");
    };
    peer.on("error", fail);
    const bind = (c: DataConnection) => {
      c.on("open", () => {
        if (this.closed) return c.close();
        this.connections.add(c);
        if (this.host) {
          this.status(`${this.connections.size + 1} players connected`);
          if (this.started) c.send({ type: "start", arena: this.arena });
        } else this.status("Connected • waiting for host");
      });
      c.on("data", (data) => {
        const p = data as Packet;
        if (!p || typeof p.type !== "string") return;
        if (this.host) {
          if (!["state", "hit", "kill", "shot", "won"].includes(p.type)) return;
          p.id = c.peer;
          this.connections.forEach((other) => {
            if (other !== c && other.open) other.send(p);
          });
        } else if (p.type === "start" && !this.started) {
          this.started = true;
          this.begin(p.arena!);
          return;
        }
        this.receive(p);
      });
      c.on("close", () => {
        this.connections.delete(c);
        if (this.closed) return;
        if (!this.host) return this.status("Host disconnected");
        this.status(`${this.connections.size + 1} players connected`);
        const p = { type: "leave", id: c.peer };
        this.receive(p);
        this.connections.forEach((x) => {
          if (x.open) x.send(p);
        });
      });
      c.on("error", fail);
    };
    peer.on("open", (key) => {
      this.id = key;
      if (this.host) this.status("Waiting for players");
      else bind(peer.connect(id, { reliable: true }));
    });
    peer.on("connection", (c) => (this.host ? bind(c) : c.close()));
    setTimeout(() => {
      if (!this.host && !this.connections.size) fail();
    }, 18000);
  }
  send(p: Omit<Packet, "id">) {
    this.connections.forEach((c) => {
      if (c.open) c.send({ ...p, id: this.id });
    });
  }
  start() {
    this.started = true;
    this.send({ type: "start", arena: this.arena });
    this.begin(this.arena);
  }
  close() {
    this.closed = true;
    this.peer?.destroy();
  }
}
