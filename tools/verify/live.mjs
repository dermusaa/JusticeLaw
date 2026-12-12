import { checkPages, issues } from "./accessibility.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cpSync, readFileSync } from "node:fs";
import https from "node:https";
import tls from "node:tls";
import { fixtureRequire, prepare, initialise, startCluster, stopCluster, client as pgClient, dir, suffix, dataDir, launch, scanner } from "./fixture.mjs";
import { randomBytes } from "node:crypto";
if (process.argv[3] !== "--fixture") prepare();
const root = process.cwd();
const tlsOptions = {key: readFileSync(dir + "/test.key"), cert: readFileSync(dir + "/test.pem")};
const messages = [];
const smtp = tls.createServer(tlsOptions, socket => {
  socket.setEncoding("utf8");
  socket.write("220 local fixture ESMTP\r\n");
  let pending = "", data = null;
  socket.on("data", chunk => {
    pending += chunk;
    while (pending.includes("\r\n")) {
      const end = pending.indexOf("\r\n");
      const line = pending.slice(0, end);
      pending = pending.slice(end + 2);
      if (data !== null) {
        if (line === ".") { messages.push(data); data = null; socket.write("250 stored\r\n"); }
        else data += line + "\n";
      } else if (line === "DATA") { data = ""; socket.write("354 send data\r\n"); }
      else if (line === "QUIT") socket.end("221 bye\r\n");
      else socket.write("250 OK\r\n");
    }
  });
});
const listen = (server, port) => new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
const command = (...args) => {
  const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], { cwd: "backend", stdio: "inherit", env: process.env });
  assert.equal(result.status, 0);
};
let appServer, browser, prisma, started = false;
const base = "https://localhost:4453";
const email = "synthetic-client@example.test";
const password = randomUUID();
const newPassword = randomUUID();
try {
  initialise();
  await startCluster(dataDir, 55453);
  started = true;
  const initial = pgClient(55453,"postgres");
  await initial.connect();
  await initial.query("CREATE DATABASE justice_e2e");
  await initial.end();
  Object.assign(process.env, {
    DOTENV_CONFIG_PATH: dir + "/unused.env", DATA_KEY: randomBytes(32).toString("hex"),
    CLAMD_PORT:"4480", DOCUMENT_RETENTION_DAYS:"0", CLIENT_WEB_URL:base,
    DATABASE_URL: "postgresql://fixture:" + suffix + "@127.0.0.1:55453/justice_e2e",
    NODE_ENV: "production",
    SESSION_SECRET: suffix + suffix,
    CLIENT_ORIGIN: base,
    FRONTEND_DIST: root + "/frontend/dist",
    TRUST_PROXY_HOPS: "0",
    SMTP_URL: "smtps://127.0.0.1:4475?tls.servername=localhost",
    MAIL_FROM: "synthetic-sender@example.test", INTAKE_NOTIFY_EMAIL: "synthetic-ops@example.test",
  });
  command("migrate", "deploy");
  command("migrate", "deploy");
  command("migrate", "diff", "--from-schema-datasource", "prisma/schema.prisma", "--to-schema-datamodel", "prisma/schema.prisma", "--exit-code");
  const { PrismaClient } = await import("../../backend/node_modules/@prisma/client/default.js");
  prisma = new PrismaClient();
  const { hashPassword } = await import("../../backend/src/services/passwordService.js");
  const admin = await prisma.user.create({data: {email: "synthetic-admin@example.test", firstName: "Fixture", lastName: "Admin", role: "ADMIN", passwordHash: await hashPassword(password), emailVerifiedAt: new Date()}});
  await prisma.practiceArea.create({data: {slug: "family-law", name: "Family Law", summary: "Synthetic", description: "Synthetic"}});
  const { createApp } = await import("../../backend/src/app.js");
  const {provision,totp,verifyFactor} = await import("../../backend/src/services/factorService.js");
  const {seed,codes} = await provision(admin.id);
  await verifyFactor(admin.id,codes[0]);
  await assert.rejects(verifyFactor(admin.id,codes[0]), {status:401});
  const {sendMail,retryMail} = await import("../../backend/src/services/mailService.js");
  await sendMail({to:email,subject:"Local retry",text:"Local synthetic retry"});
  const job = await prisma.mailJob.findFirst();
  assert.equal(job.state,"QUEUED");
  assert.ok(!job.payload.includes(email));
  await listen(smtp, 4475);
  await prisma.mailJob.update({where:{id:job.id},data:{dueAt:new Date(0)}});
  await Promise.all([retryMail(),retryMail()]);
  assert.equal(messages.length,1);
  assert.equal((await prisma.mailJob.findUnique({where:{id:job.id}})).payload,null);
  console.log("PASS local SMTP failure, lease, retry and payload cleanup");
  await listen(scanner,4480);
  appServer = https.createServer(tlsOptions, createApp());
  await listen(appServer, 4453);
  browser = await launch();
  const context = await browser.newContext({ignoreHTTPSErrors: true, reducedMotion: "reduce"});
  const page = await context.newPage();
  page.on("pageerror", e => issues.push({ script: e.name }));
  page.on("response", r => { if (r.status() >= 500 || r.status() === 429) issues.push({ response:r.status(), path:new URL(r.url()).pathname }); });
  page.setDefaultTimeout(12000);
  await page.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  // Let pending API requests finish before replacing the WebKit document.
  const navigate = async url => {
    await page.waitForLoadState("networkidle");
    return page.goto(url, { waitUntil: "networkidle" });
  };
  const go = route => navigate(base + "/" + route);
  const login = async (account, secret) => {
    await go("login");
    await page.locator("#l-email").fill(account);
    await page.locator("#l-pw").fill(secret);
    if (account === admin.email) {
      await page.getByText("Administrator sign-in").click();
      await page.locator("#factor").fill(totp(seed));
    }
    const responsePromise = page.waitForResponse(res => res.url().endsWith("/api/auth/login") && res.request().method() === "POST");
    await page.getByRole("button", {name:"Login", exact:true}).click();
    const response = await responsePromise;
    if (response.ok()) {
      const setCookie = (await response.headersArray()).find(({name})=>name.toLowerCase()==="set-cookie")?.value;
      for (const flag of ["Secure","HttpOnly","SameSite=Lax"]) assert.ok(setCookie?.split("; ").includes(flag), "Missing Set-Cookie flag " + flag);
    }
  };
  const status = async (pattern) => page.getByRole("status").filter({hasText: pattern}).waitFor();
  assert.equal((await context.request.get(base + "/api/ready")).status(), 200);
  assert.equal((await context.request.get(base + "/api/no-such-route")).status(), 404);
  assert.equal((await context.request.get(base + "/api/admin/stats")).status(), 401);
  await go("register");
  for (const [key, value] of Object.entries({firstName:"Synthetic",lastName:"Client",email,password})) await page.locator("#auth-" + key).fill(value);
  await page.getByRole("button", {name:"Register", exact:true}).click();
  await status(/verification link/);
  const link = (route) => {
    const match = messages.join("\n").replace(/=\n/g, "").replace(/=3D/g, "=").match(new RegExp("https://localhost:4453/#/" + route + "\\?token=[A-Za-z0-9_-]+"));
    assert.ok(match, "Missing captured SMTP link for " + route);
    return match[0];
  };
  await login(email,password);
  await page.getByRole("alert").filter({hasText:/verify your email/}).waitFor();
  await navigate(link("verify-email"));
  await page.getByRole("button",{name:"Verify email",exact:true}).click();
  await status(/Email verified/);
  await login(email,password);
  await page.waitForURL("**/client");
  assert.ok((await (await context.request.get(base + "/sitemap.xml")).text()).includes("/practice-areas/family-law"));
  assert.equal((await context.request.get(base + "/cases/missing")).status(),404);
  const person = await prisma.user.findUnique({where:{email}});
  const area = await prisma.practiceArea.findFirst();
  const lawyer = await prisma.lawyerProfile.create({data:{slug:"test-lawyer",title:"Counsel",bio:"Synthetic",user:{create:{firstName:"Test",lastName:"Lawyer",role:"LAWYER",passwordHash:await hashPassword(password),email:"lawyer@example.test",emailVerifiedAt:new Date()}}}});
  await prisma.case.create({data:{lawyerId:lawyer.id,clientId:person.id,practiceAreaId:area.id,title:"Sample matter",summary:"Test",reference:"TEST"}});
  await prisma.article.create({data:{slug:"sample",title:"Test article",excerpt:"Synthetic",body:"Example",category:"Test",isPublished:true}});
  await prisma.siteContent.create({data:{collection:"caseStudies",id:"sample",value:{title:"Test study",category:"Synthetic",summary:"Fixture",body:"Synthetic",art:"house"}}});
  await go("client/documents");
  await page.locator("#file-case").selectOption({index:1});
  await page.locator("#pdf").setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\n%%EOF")});
  await page.getByText("Upload document").click();
  await page.getByText("Document uploaded.").waitFor({timeout:8000});
  await page.waitForLoadState("networkidle");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("Download sample.pdf").waitFor({timeout:8000});
  const doc = await prisma.document.findFirst();
  const file = await context.request.get(base + "/api/documents/" + doc.id);
  assert.equal((await file.body()).toString(), "%PDF-1.4\n%%EOF");
  console.log("PASS document upload, reload and download");
  await go("client/messages");
  await page.getByText("Start conversation for Sample matter").click();
  await page.locator("#msg").fill("Private synthetic message");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.getByText("Private synthetic message").waitFor();
  assert.equal(await prisma.notification.count({where:{userId:lawyer.userId}}),2);
  await page.getByText("Office messages", {exact:true}).click();
  await page.getByLabel("Office message", {exact:true}).fill("Office question");
  await page.getByRole("button",{name:"Send office message"}).click();
  await page.getByText("Office question").waitFor();
  const second = await prisma.user.create({data:{firstName:"Other",lastName:"Client",email:"other@example.test",role:"CLIENT",passwordHash:await hashPassword(password),emailVerifiedAt:new Date()}});
  const other = await browser.newContext({ignoreHTTPSErrors:true});
  const loginOther = await other.request.post(base+"/api/auth/login",{data:{email:second.email,password}});
  assert.equal(loginOther.status(),200);
  const csrf = {"X-CSRF-Token":(await loginOther.json()).csrfToken};
  const otherPortal = await (await other.request.get(base+"/api/portal")).json();
  for(const key of ["cases","documents","conversations","notifications"]) assert.deepEqual(otherPortal[key],[]);
  assert.equal((await other.request.get(base+"/api/documents/"+doc.id)).status(),404);
  const thread = await prisma.conversation.findFirst();
  assert.equal((await other.request.post(base+"/api/portal/conversations/"+thread.id+"/messages",{headers:csrf,data:{body:"Synthetic test"}})).status(),404);
  assert.equal((await other.request.post(base+"/api/auth/change-password",{headers:csrf,data:{currentPassword:password,newPassword}})).status(),200);
  assert.equal(await prisma.session.count({where:{userId:second.id}}),0);
  await other.close();
  console.log("PASS second client isolation, password change and session revocation");
  console.log("PASS case conversation and notifications");
  await go("contact");
  await page.locator("#cf-name").fill("Synthetic Client");
  await page.locator("#cf-email").fill(email);
  await page.locator("#cf-area").fill("Test enquiry");
  await page.locator("#cf-message").fill("Synthetic inbox enquiry");
  await page.getByRole("button",{name:"Send message"}).click();
  await page.getByText("Request received").waitFor();
  await go("client");
  const cookie = (await context.cookies()).find(({name})=>name==="jl_sid");
  assert.ok(cookie?.secure && cookie.httpOnly);
  await page.waitForLoadState("networkidle");
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForURL("**/client", {timeout:15000});
  await page.getByRole("link",{name:"My Cases"}).first().waitFor();
  assert.equal((await context.request.get(base + "/api/admin/stats")).status(),403);
  assert.equal((await context.request.post(base + "/api/auth/logout")).status(),403);
  console.log("PASS registration, SMTP verification, secure cookie, session reload, authorization, CSRF");
  await go("book");
  await page.locator("#cf-name").fill("Synthetic Client");
  await page.locator("#cf-email").fill(email);
  await page.locator("#cf-phone").fill("+1 202 555 0101");
  await page.locator("#cf-area").selectOption("Family Law");
  await page.locator("#cf-message").fill("Synthetic consultation for automated testing.");
  await page.getByRole("button",{name:/Book Consultation/}).click();
  await page.getByText("Request received").waitFor();
  await go("client/consultations");
  await page.getByRole("cell",{name:"Family Law"}).waitFor();
  await checkPages(page,"client");
  await go("forgot-password");
  await page.locator("#auth-email").fill(email);
  await page.getByRole("button",{name:"Send reset link"}).click();
  await status(/reset link/);
  const reset = link("reset-password");
  await navigate(reset);
  await page.locator("#auth-password").fill(newPassword);
  await page.getByRole("button",{name:"Save password"}).click();
  await status(/Password changed/);
  assert.equal((await (await context.request.get(base+"/api/auth/me")).json()).user,null);
  await login(email,newPassword);
  await page.waitForURL("**/client");
  console.log("PASS consultation submission and client history, SMTP reset, session revocation, new-password login");
  await page.getByRole("button",{name:"Logout"}).first().click();
  await page.waitForURL("**/login");
  await login("lawyer@example.test", password);
  await page.waitForURL("**/lawyer");
  await checkPages(page,"lawyer");
  await page.getByRole("button",{name:"Logout"}).first().click();
  await page.waitForURL("**/login");
  await login("synthetic-admin@example.test",password);
  await page.waitForURL("**/admin");
  await assert.rejects(verifyFactor(admin.id,totp(seed, (await prisma.adminFactor.findUnique({where:{userId:admin.id}})).lastStep)),{status:401});
  console.log("PASS TOTP login, replay prevention and recovery");
  await go("admin/inbox");
  await page.getByText("Synthetic inbox enquiry").waitFor();
  await page.getByLabel("Status for Test enquiry").selectOption("RESOLVED");
  await page.waitForFunction(()=>document.querySelector("main article select")?.value==="RESOLVED");
  await page.locator("summary").filter({hasText:"Office messages"}).click();
  await page.locator("#office-contact").selectOption(person.id);
  await page.getByText("Office question").waitFor();
  await page.getByLabel("Office message",{exact:true}).fill("Office reply");
  await page.getByRole("button",{name:"Send office message"}).click();
  await page.getByText("Office reply",{exact:true}).waitFor();
  console.log("PASS office messaging");
  await page.locator("summary").filter({hasText:"Send a portal notification"}).click();
  await page.locator("#recipient").selectOption(person.id);
  await page.locator("#notice-title").fill("Record saved");
  await page.locator("#notice-body").fill("Test confirmation");
  await page.getByRole("button",{name:"Send notification"}).click();
  await page.getByText("Notification sent.").waitFor();
  const headers = { "X-CSRF-Token": (await (await context.request.get(base+"/api/auth/me")).json()).csrfToken };
  const record = await prisma.case.findFirst();
  const change = await context.request.patch(base+"/api/admin/cases/"+record.id,{headers, data:{title:record.title,summary:record.summary,status:"ACTIVE",clientId:person.id,lawyerId:lawyer.id,practiceAreaId:area.id,createdAt:"2026-12-12"}});
  assert.equal(change.status(),200);
  assert.equal(await prisma.notification.count({where:{userId:person.id}}),3);
  console.log("PASS contact inbox, case change and portal notifications");
  await go("admin/consultations");
  await page.getByRole("cell",{name:"Synthetic Client",exact:true}).waitFor();
    await page.getByRole("button",{name:"Edit Synthetic Client"}).click();
  await page.getByRole("dialog").getByLabel("Status").selectOption("Resolved");
  await page.getByRole("button",{name:"Save",exact:true}).click();
  await page.getByRole("cell",{name:"Resolved",exact:true}).waitFor();
  assert.equal((await prisma.consultationRequest.findFirst()).status,"RESOLVED");
  assert.ok(messages.some(message => message.includes("New JusticeLaw intake request") && !message.includes("Synthetic consultation for automated testing.")));
  console.log("PASS admin consultation management and SMTP staff notification without submission details");
  await checkPages(page, "admin");
  await go("");
  await checkPages(page, "public");
  await navigate(base + "/");
  await page.locator("h1").first().waitFor();
  console.log("ISSUES",JSON.stringify(issues));

  console.log("PERF", await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    return {domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd), transferKb:Math.round(performance.getEntriesByType("resource").reduce((total, r)=>total+r.transferSize, 0)/1024)};
  }));
} finally {
  await browser?.close();
  appServer?.close();
  scanner.close();
  smtp.close();
  await prisma?.$disconnect();
  if (started) stopCluster(dataDir);
}
const backupPath = dataDir + "-copy";
cpSync(dataDir, backupPath, {recursive: true});
await startCluster(backupPath,55454);
try {
  const client = pgClient(55454,"justice_e2e");
  await client.connect();
  try {
    const restored = await client.query('SELECT status FROM "ConsultationRequest"');
    assert.deepEqual(restored.rows, [{status:"RESOLVED"}]);
    assert.equal((await client.query('SELECT COUNT(*)::int AS count FROM "User"')).rows[0].count,4);
  } finally { await client.end(); }
  console.log("PASS cold local backup restored to a separate cluster; recovered accounts and consultation");
} finally {
  stopCluster(backupPath);
}
assert.equal(issues.length,0);
