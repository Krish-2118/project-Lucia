// The egg hunt's database rules, run against a real Postgres (PGlite, in memory) set up like a Supabase project.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(`../supabase/${path}`, import.meta.url), "utf8");
const hash = (token) => createHash("sha256").update(token).digest("hex");
const OPEN_EGGS = ["sunrise", "helicopter", "wanted", "boat", "gps"];
const ANSWERS = { coconut: "Example!", train: ["FIRST", "second"], rickshaw: 1 }; // riddles.example.sql
let db;

const call = async (fn, ...args) => {
  const { rows } = await db.query(`select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(",")}) as out`, args);
  return rows[0].out;
};
const answer = (token, egg, value) => call("hunt_answer", hash(token), egg, JSON.stringify(value));
const player = async (name) => {
  const id = randomUUID(), token = randomUUID();
  await db.query("insert into auth.users values ($1)", [id]);
  await call("hunt_sign_in", id, name, hash(token));
  return { id, token };
};
const as = async (role, sql) => {
  await db.exec(`set role ${role}`);
  try { return await db.query(sql); } finally { await db.exec("reset role"); }
};

before(async () => {
  db = new PGlite();
  // What a Supabase project starts with, including its generous default grants.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key);
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const file of ["20261216000000_egg_hunt", "20261216010000_symbol_answers"]) await db.exec(read(`migrations/${file}.sql`));
  await db.exec(read("riddles.example.sql"));
});

test("no API role can touch the tables, and only the server can call the functions", async () => {
  for (const role of ["anon", "authenticated", "service_role"])
    for (const table of ["players", "sessions", "riddles", "dealt", "finds", "standings"])
      await assert.rejects(as(role, `select * from hunt.${table}`), /permission denied/, `${role} ${table}`);
  const calls = ["hunt_board(10)", "hunt_me('x')", "hunt_open('x','gps')", "hunt_claim('x','gps')", "hunt_answer('x','train','1')", "hunt_sign_out('x')", `hunt_sign_in('${randomUUID()}','x','${hash("x")}')`];
  for (const role of ["anon", "authenticated"])
    for (const fn of calls) await assert.rejects(as(role, `select public.${fn}`), /permission denied/, `${role} ${fn}`);
  await as("service_role", "select public.hunt_board(10)");
  for (const role of ["anon", "authenticated", "service_role"])
    await assert.rejects(as(role, "select hunt.me(gen_random_uuid())"), /permission denied/);
});

test("without a valid session nothing is recorded or revealed", async () => {
  assert.equal(await call("hunt_me", hash("nobody")), null);
  assert.deepEqual(await call("hunt_open", hash("nobody"), "gps"), { status: "signed-out" });
  assert.deepEqual(await call("hunt_claim", hash("nobody"), "gps"), { status: "signed-out" });
  assert.deepEqual(await answer("nobody", "train", ["first", "second"]), { status: "signed-out" });
  const { token } = await player("Old S.");
  await db.query("update hunt.sessions set expires_at = now() where token_hash = $1", [hash(token)]);
  assert.equal(await call("hunt_me", hash(token)), null);
  const again = await player("Out S.");
  await call("hunt_sign_out", hash(again.token));
  assert.equal(await call("hunt_me", hash(again.token)), null);
});

test("opening is not a point, claiming is, once; an unknown egg is refused", async () => {
  const { token } = await player("Once O.");
  const open = await call("hunt_open", hash(token), "gps");
  assert.deepEqual([open.done, open.riddle, open.me.found], [false, null, []]);
  assert.equal((await call("hunt_claim", hash(token), "gps")).isNew, true);
  const second = await call("hunt_claim", hash(token), "gps");
  assert.equal(second.isNew, false);
  assert.deepEqual(second.me.found, ["gps"]);
  assert.equal((await call("hunt_open", hash(token), "gps")).done, true);
  await assert.rejects(call("hunt_claim", hash(token), "free-point"), /violates check/);
});

test("claiming cannot skip a riddle, opened or not, or switched off after it was dealt", async () => {
  const { token } = await player("Skip S.");
  assert.deepEqual(await call("hunt_claim", hash(token), "train"), { status: "riddle" });
  await call("hunt_open", hash(token), "train");
  await db.exec("update hunt.riddles set active = false");
  assert.deepEqual(await call("hunt_claim", hash(token), "train"), { status: "riddle" });
  await db.exec("update hunt.riddles set active = true");
  assert.deepEqual((await call("hunt_me", hash(token))).found, []);
});

test("an egg without a riddle can be claimed, and keeps its point when a riddle is added later", async () => {
  await db.exec("update hunt.riddles set active = false");
  const early = await player("Early E.");
  assert.equal((await call("hunt_open", hash(early.token), "coconut")).riddle, null);
  assert.equal((await call("hunt_claim", hash(early.token), "coconut")).status, "ok");
  await db.exec("update hunt.riddles set active = true");
  const again = await call("hunt_open", hash(early.token), "coconut");
  assert.deepEqual([again.done, again.riddle, again.me.found], [true, null, ["coconut"]]);
  const late = await player("Late L.");
  assert.notEqual((await call("hunt_open", hash(late.token), "coconut")).riddle, null);
});

test("opening a riddle egg is not a point, and the reply never holds the answer", async () => {
  const { token } = await player("Peek P.");
  for (const egg of Object.keys(ANSWERS)) {
    const open = await call("hunt_open", hash(token), egg);
    assert.deepEqual(open.me.found, []);
    assert.equal(open.solved, null);
    assert.ok(!("answers" in open) && !("answers" in open.riddle));
  }
  assert.deepEqual(await answer(token, "coconut", "nope"), { status: "wrong" });
});

test("a player keeps the same riddle however often they open it", async () => {
  await db.exec(`insert into hunt.riddles (egg, question, answers) select 'coconut', jsonb_build_object('kind','text','body','Q' || n), '["x"]' from generate_series(1, 30) n`);
  const { token } = await player("Roll R.");
  const bodies = new Set();
  for (let i = 0; i < 15; i++) bodies.add((await call("hunt_open", hash(token), "coconut")).riddle.body);
  assert.equal(bodies.size, 1);
  await db.exec("delete from hunt.riddles where question ->> 'body' like 'Q%'");
});

test("answers: right ones count, wrong or malformed ones do not", async () => {
  for (const [egg, right] of Object.entries(ANSWERS)) {
    const { token } = await player("Ans A.");
    assert.equal((await answer(token, egg, right)).status, "empty", "not before opening it");
    await call("hunt_open", hash(token), egg);
    for (const bad of [null, "", {}, [[], []]]) assert.equal((await answer(token, egg, bad)).status, "wrong");
    const ok = await answer(token, egg, right);
    assert.equal(ok.status, "right");
    assert.deepEqual(ok.me.found, [egg]);
    assert.equal((await call("hunt_open", hash(token), egg)).done, true);
  }
  const { token } = await player("Ord O.");
  await call("hunt_open", hash(token), "train");
  assert.equal((await answer(token, "train", ["second", "first"])).status, "wrong");
});

test("five guesses a minute, even with the right answer", async () => {
  const { token } = await player("Fast F.");
  await call("hunt_open", hash(token), "rickshaw");
  for (let i = 0; i < 5; i++) assert.equal((await answer(token, "rickshaw", 7)).status, "wrong");
  const blocked = await answer(token, "rickshaw", 1);
  assert.equal(blocked.status, "wait");
  assert.ok(blocked.seconds >= 1 && blocked.seconds <= 60);
  await db.exec("update hunt.dealt set window_start = now() - interval '61 seconds'");
  assert.equal((await answer(token, "rickshaw", 1)).status, "right");
});

test("the board lists only finishers, first to finish first, with no ids", async () => {
  const finish = async (name, at) => {
    const { id, token } = await player(name);
    for (const egg of OPEN_EGGS) await call("hunt_claim", hash(token), egg);
    for (const [egg, right] of Object.entries(ANSWERS)) { await call("hunt_open", hash(token), egg); await answer(token, egg, right); }
    await db.query("update hunt.finds set found_at = $2 where player_id = $1", [id, at]);
    return token;
  };
  await finish("Second S.", "2026-12-16T10:00:00Z");
  const first = await finish("First F.", "2026-12-16T09:00:00Z");
  const board = await call("hunt_board", 100);
  assert.deepEqual(board.map((row) => [row.place, row.name]), [[1, "First F."], [2, "Second S."]]);
  assert.deepEqual(Object.keys(board[0]).sort(), ["finishedAt", "name", "place"]);
  assert.equal((await call("hunt_me", hash(first))).place, 1);
});

test("at most five devices stay signed in", async () => {
  const { id } = await player("Many M.");
  for (let i = 0; i < 8; i++) await call("hunt_sign_in", id, "Many M.", hash(randomUUID()));
  const { rows } = await db.query("select count(*)::int n from hunt.sessions where player_id = $1", [id]);
  assert.equal(rows[0].n, 5);
});
