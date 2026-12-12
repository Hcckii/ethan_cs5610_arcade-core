// rollDice(count, random)：搖 count 顆骰子
// isHigherBid(bid, previousBid)：判斷新的 bid 有沒有比上一個高
// countMatching(allDice, face)：數某個點數有幾顆，要把 1 算進去
// resolveChallenge(bid, allDice)：判斷 bid 成不成立，也就是誰輸

function rollDice(count, random){
    const range = 6;
    const myDice = [];
    while (myDice.length<count){
        const dice = Math.floor(random() * range)+1;
        myDice.push(dice);
    }
    return myDice;
}

function isHigherBid(bid, previousBid){
    //bid, previousBid = {'face':x, 'amount':y}
    const {face, amount} = bid;
    if(previousBid===null){
        return (face<=6 && amount>0)
    }
    const {face:pFace, amount:pAmount} = previousBid;
    return (face<=6 && (face>pFace && amount>=pAmount) || (amount>pAmount));
}

function countMatching(allDice, face){
    let res = 0;
    for(const dice of allDice){
        if (dice === face || dice === 1){
            res ++;
        }
    }
    return res;
}

function resolveChallenge(bid, allDice){
    //bid = {'face':x, 'amount':y}
    //allDice = []
    const {face, amount} = bid;
    const res = countMatching(allDice, face);
    return res>=amount;
}