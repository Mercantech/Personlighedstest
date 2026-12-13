import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import express from "express";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import pg from "pg";

const subject = randomUUID();
const other = randomUUID();
const createdAt = "2026-12-13T10:00:00.000Z";
const profile = { code: "EXFJ", length: 30, createdAt };
const record = {
  ...profile,
  id: randomUUID(),
  name: "Testperson",
  instrument: "test",
  scores: [72, 50, 20, 66, 54],
  answers: Array(30).fill(1),
};
let db, issuer, server, token;

before(async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const key = await exportJWK(publicKey);
  const app = express();
  app.get("/jwks.json", (_req, res) => res.json({ keys: [{ ...key, kid: "local" }] }));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  issuer = `http://127.0.0.1:${server.address().port}`;
  process.env.AUTH_ISSUER = issuer;
  process.env.AUTH_AUDIENCE = "mercantec-apps";
  process.env.JWKS_URI = `${issuer}/jwks.json`;
  db = await import("../src/db.js");
  const { router } = await import("../src/routes.js");
  app.use(express.json(), router);
  token = (sub, claims = {}, kid = "local") =>
    new SignJWT({
      sub, iss: issuer, aud: "mercantec-apps",
      exp: Math.floor(Date.now() / 1000) + 60,
      ...claims,
    })
      .setProtectedHeader({ alg: "RS256", kid })
      .sign(privateKey);
});

after(async () => {
  server.close();
  await db.pool.end();
});

async function summary(bearer) {
  const response = await fetch(`${issuer}/me/profile-summary?sub=${other}`, {
    headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
  });
  assert.match(response.headers.get("cache-control"), /no-store/);
  return response;
}

test("Resumé kræver gyldigt Mercantec-login med sub og udløbstid", async (t) => {
  const query = t.mock.method(db.pool, "query", async () => ({ rows: [] }));
  for (const bearer of [
    null,
    await token(subject, { aud: "andet" }),
    await token(subject, { exp: 1 }),
    await token(subject, { exp: undefined }),
    await token(subject, {}, ""),
    await token("forkert"),
  ]) {
    assert.equal((await summary(bearer)).status, 401);
  }
  assert.equal(query.mock.callCount(), 0);
});

test("LUP får kun kontoens kode, længde og tidspunkt, uden at oprette en konto", async (t) => {
  const query = t.mock.method(db.pool, "query", async () => ({
    rows: [{ ...record, created_at: new Date(createdAt) }],
  }));
  const response = await summary(await token(subject));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { result: profile });
  assert.equal(query.mock.callCount(), 1);
  const [sql, params] = query.mock.calls[0].arguments;
  assert.match(sql, /^SELECT r.code, r.length, r.created_at /);
  assert.deepEqual(params, [subject]);
});

test("Tom og ugyldig profil returneres som null, inklusiv ugyldige akser og datoer", async (t) => {
  let row;
  t.mock.method(db.pool, "query", async () => ({ rows: row ? [row] : [] }));
  assert.equal(await db.getCurrentProfileSummary(subject), null);
  for (const changes of [
    { code: "ENTX!" }, { code: "EFTJ" }, { code: "xxxx" },
    { length: 29 }, { length: 151 }, { length: 49.5 },
    { created_at: new Date(NaN) }, { created_at: Infinity },
  ]) {
    row = { ...record, created_at: new Date(createdAt), ...changes };
    assert.equal(await db.getCurrentProfileSummary(subject), null);
  }
  row = { code: "XXXX", length: 150, created_at: new Date(createdAt) };
  assert.deepEqual(await db.getCurrentProfileSummary(subject), { code: "XXXX", length: 150, createdAt });
});

test("Kun færdige besvarelser med gyldig profil gemmes", async (t) => {
  const query = t.mock.method(db.pool, "query", async () => ({ rowCount: 1 }));
  for (const changes of [
    { length: 0 }, { length: 29 }, { length: 151 }, { length: 40 },
    { code: "NTJP" }, { answers: Array(30).fill(null) },
    { scores: [20, 50, 75, 35, 101] }, { createdAt: "ugyldig" },
  ]) {
    await assert.rejects(db.upsertResult(subject, { ...record, ...changes }), /Ugyldigt resultat/);
  }
  assert.equal(query.mock.callCount(), 0);
});

test("PostgreSQL holder aktuel profil, samling og andre konti adskilt", {
  skip: !process.env.SAMSPIL_TEST_DATABASE_URL && "Kræver SAMSPIL_TEST_DATABASE_URL",
}, async (t) => {
  const client = new pg.Client({ connectionString: process.env.SAMSPIL_TEST_DATABASE_URL });
  await client.connect();
  t.after(async () => {
    await client.query("ROLLBACK");
    await client.end();
  });
  await client.query("BEGIN");
  const schema = "test_" + randomUUID().replaceAll("-", "");
  await client.query(`CREATE SCHEMA ${schema}; SET LOCAL search_path TO ${schema}`);
  await client.query(await readFile(new URL("../db/init.sql", import.meta.url), "utf8"));
  t.mock.method(db.pool, "query", (...args) => client.query(...args));
  const bearer = await token(subject);
  assert.deepEqual(await (await summary(bearer)).json(), { result: null });
  assert.equal((await db.query("SELECT sub FROM accounts")).rowCount, 0);

  const put = async (item, path = "/me/result") =>
    fetch(issuer + path, {
      method: "PUT",
      headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
  assert.deepEqual(await (await put(record)).json(), { result: record });
  const collected = { ...record, id: randomUUID(), code: "ISTJ" };
  assert.equal((await put(collected, "/me/results/" + collected.id)).status, 200);
  assert.equal((await db.listResults(subject)).length, 2);
  assert.deepEqual(await (await summary(bearer)).json(), { result: profile });

  await db.upsertAccount({ sub: other });
  const second = { ...record, id: randomUUID(), code: "XXXX" };
  await db.upsertResult(other, second, { asCurrent: true });
  assert.equal((await put(second)).status, 400);
  assert.equal((await put(second, "/me/results/" + second.id)).status, 400);
  assert.deepEqual(await db.getCurrentResult(subject), { ...record, balanced: false });
  assert.deepEqual(await (await summary(bearer)).json(), { result: profile });

  // En gammel ugyldig reference må heller ikke åbne en anden brugers profil.
  await db.query("UPDATE accounts SET current_result_id=$1 WHERE sub=$2", [record.id, other]);
  assert.equal(await db.getCurrentResult(other), null);
  assert.deepEqual(await (await summary(await token(other))).json(), { result: null });
  await db.adminDeleteResult(record.id);
  assert.deepEqual(await (await summary(bearer)).json(), { result: null });
  assert.deepEqual((await db.listResults(subject)).map((item) => item.id), [collected.id]);
});
