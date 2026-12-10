# Blood Roulette

Bet your chips on a bleeding single-zero wheel and see how many you can crawl
away with. A losing spin splatters blood across the table with a scream; a
winning one gets a howl.

## How to play

- You start the round with 100 chips and 10 spins.
- Click a number, or one of the outside bets under the board (1-18, Even, Red,
  Black, Odd, 19-36), to put a 10 chip bet on it. Click again to add another
  chip. You can bet on as many spots as your chips allow.
- Click **Clear bets** to take your chips back, or **Spin** to spin the wheel.
  The pocket that stops under the pointer at the top wins.
- The round ends after the tenth spin, or sooner if you have fewer than 10
  chips left. Click on the game over screen to play another round.

## Scoring

| Bet                | Wins when the ball lands on | Pays    |
| ------------------ | --------------------------- | ------- |
| A number (0 to 36) | that number                 | 35 to 1 |
| Red or Black       | a number of that colour     | 1 to 1  |
| Odd or Even        | an odd or even number       | 1 to 1  |
| 1-18 or 19-36      | a number in that half       | 1 to 1  |

A winning bet gets its stake back as well. Zero is poison green: it loses every
outside bet, and only a bet on 0 itself wins.

Your score is the number of chips you hold when the round ends, and it is
saved to the carnival's score board.

## Files

- `game.ts`: the game logic (`createState`, `placeBet`, `clearBets`, `spin`,
  `step`, `settle`, `wins`, `lostLastSpin`, `bloodSplats`) and the `roulette`
  entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
