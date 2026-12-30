# PaperTrail

A small order tracker for an operations team, with a status page for customers.

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm start      # builds, loads the sample data, then open http://localhost:3000
npm test
```

| Page | Address |
| --- | --- |
| All orders | `/` |
| Today's 10 (Part 2) | `/today` |
| Customer status page | `/status` (try `PT-1004` with `lucas.pereira@example.com`) |

- **Change today's date:** edit `TODAY` in [`server/config.ts`](server/config.ts), or run `TODAY=2027-01-14 npm start`.
- **Start again from the sample data:** stop the app, then run `npm run reset`.
- **Work on the code:** `npm run dev`, then open http://localhost:5173.

## How it's built

NestJS serves the API and the built React pages. Data is in SQLite.

- `server/rules/` has every business rule as plain functions: due dates, late and at risk, stage moves, today's 10. Nothing in there knows about HTTP or the database.
- `server/orders/` and `server/status/` are the staff API and the customer API.
- `web/src/` has the React pages.
- `test/` covers the rules and the real API, using the sample data in an in-memory database.

## Choices I made where things were unclear

**Rules**

- **A hold doesn't stop the clock.** The brief says late means the due date has passed and the order isn't delivered, so held orders can be late. The customer is waiting either way.
- **Late and at risk use our target only.** `neededBy` is shown next to the due date and used in Today's 10, but it doesn't change the late label.
- **An order received at a weekend** starts counting on Monday, like one received on Friday.
- **There is no undo.** Stages only go forward, one at a time.
- **A move names the stage it wants**, not just "next". If two people click at once, the second request is rejected instead of skipping a stage.
- **`stageSince` restarts** when an order goes on or off hold.
- **History timestamps** use the app's date with the real time in India.

**Data**

- **PT-1003** has capitals and a trailing space in its email. Emails are cleaned on import and again when a customer looks up an order.
- **PT-1007 and PT-1008** look like the same order entered twice. I kept both and flagged them, because only the customer can say if they wanted two.
- **PT-1009** is on hold with no reason. It is imported and shown as "None recorded". New holds must have a reason.
- **PT-1006** was received on a Saturday.
- Anything the import can't make sense of stops it with an error, and nothing is loaded.

**Customer page**

- Customers don't see hold reasons, staff names, history, the late label or possible duplicates. A hold reason is an internal note, so they're told the order is paused and to contact us.
- If an order is late, the page says so and apologises.
- A wrong email and an unknown reference get the same answer, so nobody can find out which references exist.

## Part 2: which 10 should she pick?

**How it picks.** Today's 10 leaves out orders she can't move today: delivered ones, and submitted or held ones that changed less than 3 working days ago. The rest are sorted by closest deadline, which is our due date or the customer's date, whichever is earlier. So PT-1011, due on the 22nd but needed by the 14th, moves up. Ties go to the order nearest delivery, because it's quickest to finish. Each row says what to do and why. I chose sorting over a score because she can check it at a glance and disagree with it.

**Where it picks badly.** If 10 orders are already late, they fill the list. An order due today, which she could still save, is left out and becomes late too.

**What I'd ask her first**

- Is it better to save an order that's still on time, or finish one that's already late?
- What can you really do about a submitted order? Does chasing work?
- How long does each kind of task take? Ten deliveries may be less work than three document checks.

## The tool that was new to me: NestJS

I learned it by running the app and following one "Move" click through the code, from the controller to the service to the database.

Dependency injection confused me most. `OrdersService` never creates its own database, and at first I couldn't see where it came from. It asks for one with `@Inject(DATABASE)`, and NestJS passes in the one set up in `app.module.ts`. The tests use the same idea to swap in an in-memory database.

## How I used AI

Claude wrote most of the code, the tests and the first draft of this README from the brief.

**One thing it got wrong:** the React code imported its types from the same file as a NestJS service. The server compiled, but the web build failed on the NestJS decorators. The shared types now live in `server/orders/order-view.ts`, which has no NestJS code in it.

**What I checked:** I ran the app, moved PT-1003 a stage, put it on hold and took it off, and checked its history. I looked up PT-1004 as a customer and confirmed the hold reason stays hidden. I read the stage rules, the Today's 10 rule and the function that saves each change, and I ran the tests.

## What's unfinished

- **No login.** Anyone who can reach the app can open the staff pages and API. It needs one before real use.
- **No limit on status lookups.** Someone could try many emails against one reference. I'd add rate limiting.
- **No way to log a chase.** An order she chased today is on the list again tomorrow. I'd build this next.
- **Order details can't be edited**, so PT-1009's missing reason can't be filled in without ending the hold.
- **There are no automated browser tests.**

**Time spent:** about 3 hours of my own time. Claude wrote most of the code.
