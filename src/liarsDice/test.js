import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rollDice,
  isValidBid,
  isHigherBid,
  countMatching,
  resolveChallenge,
  aiMove,
} from "./index.js";

// ---------- rollDice ----------

test("rollDice uses count and the injected random", () => {
  assert.deepEqual(rollDice(3, () => 0), [1, 1, 1]);
  assert.deepEqual(rollDice(2, () => 0.99), [6, 6]);
  assert.equal(rollDice(5, Math.random).length, 5);
});

// ---------- isValidBid ----------

test("isValidBid rejects bad shapes", () => {
  assert.equal(isValidBid({ face: 9, amount: 10 }), false);
  assert.equal(isValidBid({ face: 1, amount: 5 }), false); // no bidding on ones
  assert.equal(isValidBid({ face: 3.5, amount: 2 }), false);
  assert.equal(isValidBid({ face: 4, amount: 0 }), false);
  assert.equal(isValidBid(null), false);
  assert.equal(isValidBid("4 of 2"), false);
  assert.equal(isValidBid({ face: 4, amount: 2 }), true);
});

// ---------- isHigherBid ----------

test("isHigherBid", () => {
  assert.equal(isHigherBid({ face: 3, amount: 4 }, { face: 2, amount: 3 }), true);  // more dice
  assert.equal(isHigherBid({ face: 6, amount: 4 }, { face: 5, amount: 4 }), true);  // same amount, higher face
  assert.equal(isHigherBid({ face: 5, amount: 4 }, { face: 5, amount: 4 }), false); // identical
  assert.equal(isHigherBid({ face: 6, amount: 2 }, { face: 3, amount: 5 }), false); // fewer dice
  assert.equal(isHigherBid({ face: 9, amount: 10 }, { face: 2, amount: 3 }), false); // invalid face
  assert.equal(isHigherBid({ face: 4, amount: 1 }, null), true);                     // first bid
  assert.equal(isHigherBid({ face: 4, amount: 1 }, undefined), true);
});

// ---------- countMatching / resolveChallenge ----------

test("ones are wild in counting and challenges", () => {
  const table = [5, 5, 1, 3, 6, 2, 5, 4, 4, 1, 6, 6, 3, 2, 5];
  assert.equal(countMatching(table, 5), 6); // four 5s + two 1s
  assert.equal(resolveChallenge({ face: 5, amount: 5 }, table), true);  // bid holds → challenger loses
  assert.equal(resolveChallenge({ face: 5, amount: 6 }, table), true);  // exactly enough still holds
  assert.equal(resolveChallenge({ face: 5, amount: 7 }, table), false); // bluff → bidder loses
});

// ---------- aiMove ----------

test("aiMove: first bid is always a legal bid, even with all ones", () => {
  const move = aiMove([1, 1, 1, 1, 1], 15, null);
  assert.equal(move.type, "bid");
  assert.equal(isValidBid(move.bid), true);
});

test("aiMove: challenges a bid that looks impossible", () => {
  // no sixes (and no ones) in hand; 14 sixes out of 15 dice is very unlikely
  const move = aiMove([2, 3, 4, 5, 2], 15, { face: 6, amount: 14 });
  assert.equal(move.type, "challenge");
});

test("aiMove: raises a low bid it can support", () => {
  const prev = { face: 3, amount: 2 };
  const move = aiMove([3, 3, 3, 5, 6], 15, prev);
  assert.equal(move.type, "bid");
  assert.equal(isHigherBid(move.bid, prev), true);
});

test("aiMove: raises on its best face", () => {
  // three sixes + a wild one = 4 sixes in hand → "4 of 6" beats "4 of 2"
  const move = aiMove([6, 6, 6, 1, 5], 15, { face: 2, amount: 4 });
  assert.deepEqual(move, { type: "bid", bid: { face: 6, amount: 4 } });
});

test("aiMove: any bid it makes is legal (random hands)", () => {
  for (let i = 0; i < 500; i++) {
    const myDice = rollDice(1 + Math.floor(Math.random() * 5), Math.random);
    const total = myDice.length + Math.floor(Math.random() * 20);
    const prev = Math.random() < 0.2
      ? null
      : { face: 2 + Math.floor(Math.random() * 5), amount: 1 + Math.floor(Math.random() * total) };
    const move = aiMove(myDice, total, prev);
    if (move.type === "bid") {
      assert.equal(isHigherBid(move.bid, prev), true);
    } else {
      assert.notEqual(prev, null); // never challenge the first bid
    }
  }
});