import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, join } from "node:path";
import { createServer } from "node:net";
import assert from "node:assert/strict";

const modules = resolve(process.env.VERIFY_NODE_MODULES || "tools/verify/node_modules");
export const fixtureRequire = createRequire(join(modules, "fixture.js"));
export const engine = process.argv[2] || "chromium";
assert.ok(["chromium","webkit","firefox"].includes(engine));
const pw = fixtureRequire("playwright");
export const browserType = pw[engine];

export function launch() {
  return browserType.launch({ ...(engine === "chromium" && process.env.LOCAL_CHROME ?
    { executablePath: process.env.LOCAL_CHROME } : {}) });
}

const bin = process.env.PG_BIN || join(modules, "@embedded-postgres/windows-x64/native/bin");
const exe = name => join(bin, name + (process.platform === "win32" ? ".exe" : ""));
function run(file, args) {
  const result = spawnSync(file, args, { encoding: "utf8", timeout: 90000 });
  if (result.status !== 0) throw new Error(file + " failed. " + (result.error?.code || result.stderr?.slice(-400)));
}

export function prepare() {
  mkdirSync(".verify", {recursive:true});
  const dir = mkdtempSync(resolve(".verify/local-"));
  const gitSSL = "C:/Program Files/Git/usr/bin/openssl.exe";
  run(existsSync(gitSSL) ? gitSSL : "openssl", ["req","-x509","-newkey","rsa:2048","-nodes",
    "-keyout",join(dir,"test.key"),"-out",join(dir,"test.pem"),"-days","1","-subj","/CN=localhost",
    "-addext","subjectAltName=DNS:localhost,IP:127.0.0.1"]);
  const child = spawnSync(process.execPath,[process.argv[1],engine,"--fixture",dir],{
    stdio:"inherit", env:{...process.env, NODE_EXTRA_CA_CERTS:join(dir,"test.pem")},
  });
  process.exit(child.status ?? 1);
}

export const suffix = randomUUID();
export const dir = process.argv[4];
export const dataDir = dir && join(dir,"data");
export function initialise() {
  assert.ok(dir.startsWith(resolve(".verify/local-")) && !existsSync(dataDir));
  const path = join(dir,"test.key.password");
  writeFileSync(path, suffix + "\n", {mode:0o600,flag:"wx"});
  run(exe("initdb"),["-D",dataDir,"-U","fixture","--encoding=UTF8","--locale=C","--auth=scram-sha-256","--pwfile="+path]);
}
export function startCluster(path, port) {
  return new Promise((resolve, reject) => {
    const process = spawn(exe("postgres"), ["-D",path,"-h","127.0.0.1","-p",String(port)], { windowsHide:true });
    const timer = setTimeout(() => {
      process.kill();
      reject(new Error("PostgreSQL startup timed out"));
    }, 30000);
    process.on("error", reject);
    process.on("exit", code => { clearTimeout(timer); reject(new Error("PostgreSQL exited " + code)); });
    let ready = false;
    process.stderr.on("data", bytes => {
      if (bytes.toString().includes("ready to accept connections")) {
        clearTimeout(timer);
        ready = true;
        resolve();
      } else if (!ready && bytes.toString().includes("FATAL")) console.error("PostgreSQL startup failed.");
    });
  });
}
export function stopCluster(path) {
  assert.ok(path === dataDir || path === dataDir + "-copy");
  run(exe("pg_ctl"),["stop","-D",path,"-m","fast","-w"]);
}
export function client(port, database) {
  return new (fixtureRequire("pg").Client)({ host:"127.0.0.1", port, database, user:"fixture", password:suffix });
}

// Protocol fixture only. No malware engine or samples are required.
export const scanner = createServer(socket => {
  let data = Buffer.alloc(0);
  socket.on("error", () => {});
  socket.on("data", bytes => {
    data = Buffer.concat([data, bytes]);
    if (data.length < 14) return;
    assert.equal(data.subarray(0,10).toString(), "zINSTREAM\0");
    let pos = 10;
    while (pos + 4 <= data.length) {
      const size = data.readUInt32BE(pos);
      if (!size) {
        socket.end(data.includes("fixture-block") ? "stream: Synthetic FOUND\0" : "stream: OK\0");
        return;
      }
      pos += 4 + size;
    }
  });
});
