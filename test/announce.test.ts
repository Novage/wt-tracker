/**
 * Copyright 2019 Novage LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { FastTracker } from "../src/fast-tracker.ts";
import { describe, it, expect } from "vitest";

describe("announce", () => {
  it("should add peers to swarms on announce", () => {
    const tracker = new FastTracker<{}>(undefined, () => undefined);

    const peer0 = {
      sendMessage: () => {},
    };
    let announceMessage = {
      action: "announce",
      event: "started" as string | undefined,
      info_hash: "swarm1",
      peer_id: "0",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer0);

    const peerContext0 = tracker.swarms
      .get("swarm1")
      ?.peers.find((pd) => pd.peerId === "0");

    expect(tracker.swarms).to.have.all.keys("swarm1");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(1);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
    ]);

    const peer1 = {
      sendMessage: () => {},
    };
    announceMessage = {
      action: "announce",
      event: undefined,
      info_hash: "swarm1",
      peer_id: "1",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer1);

    const peerContext1 = tracker.swarms
      .get("swarm1")
      ?.peers.find((pd) => pd.peerId === "1");

    expect(tracker.swarms).to.have.all.keys("swarm1");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
      peerContext1,
    ]);

    announceMessage = {
      action: "announce",
      event: "started",
      info_hash: "swarm1",
      peer_id: "1",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer1);

    expect(tracker.swarms).to.have.all.keys("swarm1");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
      peerContext1,
    ]);

    const peer2 = {
      sendMessage: () => {},
    };
    announceMessage = {
      action: "announce",
      event: "completed",
      info_hash: "swarm2",
      peer_id: "2_0",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer2);

    const peerContext2_2 = tracker.swarms
      .get("swarm2")
      ?.peers.find((pd) => pd.peerId === "2_0");

    expect(tracker.swarms).to.have.all.keys("swarm1", "swarm2");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
      peerContext1,
    ]);
    expect(tracker.swarms.get("swarm2")!.peers).to.have.lengthOf(1);
    expect(tracker.swarms.get("swarm2")!.peers).to.include.members([
      peerContext2_2,
    ]);

    const peer3 = {
      sendMessage: () => {},
    };
    announceMessage = {
      action: "announce",
      event: "completed",
      info_hash: "swarm2",
      peer_id: "2_1",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer3);

    const peerContext2_1 = tracker.swarms
      .get("swarm2")!
      .peers.find((pd) => pd.peerId === "2_1");

    expect(tracker.swarms).to.have.all.keys("swarm1", "swarm2");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
      peerContext1,
    ]);
    expect(tracker.swarms.get("swarm2")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm2")!.peers).to.include.members([
      peerContext2_1,
      peerContext2_2,
    ]);

    announceMessage = {
      action: "announce",
      event: "completed",
      info_hash: "swarm2",
      peer_id: "1",
      offers: new Array<unknown>(),
      numwant: 100,
    };
    tracker.processMessage(announceMessage, peer1);

    expect(tracker.swarms).to.have.all.keys("swarm1", "swarm2");
    expect(tracker.swarms.get("swarm1")!.peers).to.have.lengthOf(2);
    expect(tracker.swarms.get("swarm1")!.peers).to.include.members([
      peerContext0,
      peerContext1,
    ]);
    expect(tracker.swarms.get("swarm2")!.peers).to.have.lengthOf(3);
    expect(tracker.swarms.get("swarm2")!.peers).to.include.members([
      peerContext1,
      peerContext2_1,
      peerContext2_2,
    ]);
  });

  it("should handle paused announces as periodic announces", () => {
    const sent: [Record<string, unknown>, unknown][] = [];
    const tracker = new FastTracker<{}>(undefined, (json, connection) => {
      sent.push([{ ...json }, connection]);
    });
    const seed = {};
    const partial = {};

    try {
      tracker.processMessage(
        {
          action: "announce",
          info_hash: "swarm1",
          peer_id: "seed",
          numwant: 10,
          offers: [],
        },
        seed,
      );

      // BEP 21: a partial seed sends "paused" on every announce, the first one too.
      const paused = {
        action: "announce",
        event: "paused",
        info_hash: "swarm1",
        peer_id: "partial",
        left: 1024,
        numwant: 10,
        offers: [{ offer: { type: "offer", sdp: "sdp" }, offer_id: "o1" }],
      };
      expect(() => tracker.processMessage(paused, partial)).not.to.throw();

      const swarm = tracker.swarms.get("swarm1");
      expect(swarm?.peers.map((p) => p.peerId)).to.have.members([
        "seed",
        "partial",
      ]);
      expect(swarm?.completedCount).to.equal(0);
      // The seed got the partial seed's offer.
      expect(
        sent.some(
          ([json, connection]) =>
            connection === seed &&
            json.offer_id === "o1" &&
            json.peer_id === "partial",
        ),
      ).to.equal(true);

      // Later paused announces keep the peer.
      expect(() =>
        tracker.processMessage({ ...paused, offers: [] }, partial),
      ).not.to.throw();
      expect(tracker.swarms.get("swarm1")?.peers).to.have.lengthOf(2);
    } finally {
      tracker.dispose();
    }
  });

  it("should handle update announces as periodic announces", () => {
    const tracker = new FastTracker<{}>(undefined, () => {});
    const update = {
      action: "announce",
      event: "update",
      info_hash: "swarm1",
      peer_id: "peer",
      left: 0,
      numwant: 10,
      offers: [],
    };

    try {
      // The reference tracker's name for a periodic announce; the first one adds the peer.
      expect(() => tracker.processMessage(update, {})).not.to.throw();
      const swarm = tracker.swarms.get("swarm1");
      expect(swarm?.peers.map((p) => p.peerId)).to.deep.equal(["peer"]);
      expect(swarm?.completedCount).to.equal(1);
    } finally {
      tracker.dispose();
    }
  });
});
