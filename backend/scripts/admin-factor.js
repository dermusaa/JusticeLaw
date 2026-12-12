import { createInterface } from "node:readline/promises";
import { prisma } from "../src/config/prisma.js";
import { base32, provision } from "../src/services/factorService.js";

const mode = process.argv[2];
if (!process.stdin.isTTY || !process.stdout.isTTY || !["enroll", "rotate"].includes(mode))
  throw new Error("Use a private interactive terminal with enroll or rotate.");
const terminal = createInterface({ input: process.stdin, output: process.stdout });
try {
  const email = (await terminal.question("Verified administrator email: ")).trim().toLowerCase();
  const user = await prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  if (await terminal.question("Confirm identity checked and private handoff ready. Type " + mode + ": ") === mode) {
    const { seed, codes } = await provision(user.id, mode === "rotate");
    console.log("JusticeLaw TOTP, SHA1, 6 digits, 30 seconds\n" + base32(seed));
    console.log("Store single-use recovery codes separately\n" + codes.join("\n"));
  }
} catch {
  console.error("Provisioning failed. Verify the account, mode, database and data key.");
  process.exitCode = 1;
} finally {
  terminal.close();
  await prisma.$disconnect();
}
