export const DICE_PER_PLAYER = 5;
export const MIN_BID_FACE = 2;
export const MAX_FACE = 6;

/**
 * Roll `count` dice.
 * @param {number} count
 * @param {() => number} random  returns a number in [0, 1), e.g. Math.random
 * @returns {number[]}  faces 1–6
 */
export function rollDice(count, random) {
  const dice = [];
  while (dice.length < count) {
    dice.push(Math.floor(random() * MAX_FACE) + 1);
  }
  return dice;
}

/**
 * Is this a well-formed bid? (shape and range only, not compared to anything)
 * @param {unknown} bid  expected shape: { face, amount }
 * @returns {boolean}
 */
export function isValidBid(bid) {
  if (bid === null || typeof bid !== 'object') return false;
  const { face, amount } = bid;
  return (
    Number.isInteger(face) &&
    face >= MIN_BID_FACE &&
    face <= MAX_FACE &&
    Number.isInteger(amount) &&
    amount >= 1
  );
}

/**
 * Does `bid` legally raise `previousBid`?
 * previousBid is null/undefined for the first bid of a round.
 * @returns {boolean}
 */
export function isHigherBid(bid, previousBid) {
  if (!isValidBid(bid)) return false;
  if (previousBid == null) return true; // first bid of the round

  const { face, amount } = bid;
  const { face: pFace, amount: pAmount } = previousBid;

  return amount > pAmount || (amount === pAmount && face > pFace);
}

/**
 * Count dice that match `face`, with ones counting as wild.
 * @param {number[]} allDice  flat array of every die on the table
 * @param {number} face
 * @returns {number}
 */
export function countMatching(allDice, face) {
  let count = 0;
  for (const die of allDice) {
    if (die === face || die === 1) count++;
  }
  return count;
}

/**
 * Does the bid hold up when all dice are revealed?
 * @returns {boolean}  true  → bid holds, the CHALLENGER loses a die
 *                     false → bid was a bluff, the BIDDER loses a die
 */
export function resolveChallenge(bid, allDice) {
  return countMatching(allDice, bid.face) >= bid.amount;
}

/**
 * The bid face (2–6) this hand supports best, and how many of our dice back it.
 * Ones count as wild. Ties go to the higher face, which is easier to raise with.
 * @param {number[]} myDice
 * @returns {{ face: number, amount: number }}
 */
function countMaxDice(myDice) {
    let face = MIN_BID_FACE;
    let amount = countMatching(myDice, MIN_BID_FACE);
    for (let f = MIN_BID_FACE + 1; f <= MAX_FACE; f++) {
      const res = countMatching(myDice, f);
      if (res >= amount) {
        amount = res;
        face = f;
      }
    }
    return { face, amount };
  }
  
  /**
   * Expected number of dice on the table showing `face` (ones wild):
   * the ones we can see, plus 1/3 of everyone else's dice.
   * @param {number} myCount       how many of our own dice match
   * @param {number} myDiceCount   how many dice we hold
   * @param {number} totalDice     dice left on the whole table
   * @returns {number}
   */
  function predictBidAmount(myCount, myDiceCount, totalDice) {
    return myCount + (totalDice - myDiceCount) / 3;
  }
  
  /**
   * Decide an AI player's move. Only sees its own dice and the dice COUNT,
   * never other players' faces.
   * @param {number[]} myDice
   * @param {number} totalDice
   * @param {{ face: number, amount: number } | null} previousBid
   * @returns {{ type: "challenge" } | { type: "bid", bid: { face: number, amount: number } }}
   */
  export function aiMove(myDice, totalDice, previousBid) {
    const best = countMaxDice(myDice);
  
    // First bid of the round: bid only what our own dice guarantee
    if (previousBid == null) {
      return { type: "bid", bid: { face: best.face, amount: Math.max(1, best.amount) } };
    }
  
    // Is the previous bid more than we expect to be on the table?
    const myCount = countMatching(myDice, previousBid.face);
    const expected = predictBidAmount(myCount, myDice.length, totalDice);
    if (previousBid.amount > expected) {
      return { type: "challenge" };
    }
  
    // Raise as little as possible, on the face we hold most of
    const amount = best.face > previousBid.face ? previousBid.amount : previousBid.amount + 1;
    const bid = { face: best.face, amount };
  
    // Safety net: never send an illegal bid
    if (!isHigherBid(bid, previousBid)) {
      return { type: "challenge" };
    }
    return { type: "bid", bid };
  }