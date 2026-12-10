import "dotenv/config";
import bcrypt from "bcryptjs";

import { UserRole, UserStatus } from "../src/generated/prisma/enums.ts";
import { prisma } from "../src/lib/prisma.js";

const domain = "advancedairvac.com";
const temporaryPassword = "1234";

const technicians = [
  ["jackv", "Jack Vanderbilt"],
  ["mikem", "Mike Memmel"],
  ["joen", "Joe Nathan"],
  ["robertol", "Roberto Lopez"],
  ["robk", "Rob Kile"],
  ["joer", "Joe Rascon"],
  ["trevorm", "Trevor McCarty"],
  ["tannerc", "Tanner Cummings"],
  ["fabianl", "Fabian Lopez"],
  ["julioa", "Julio Alatorre"],
  ["robertoljr", "Roberto Lopez Jr"],
  ["alanr", "Alan Rivera"],
  ["deomarc", "Deomar Contreras"],
  ["miked", "Mike DiDonato"],
];

const accounts = [
  ["admin", "Tech Tracker Admin", UserRole.ADMIN],
  ["developer", "Tech Tracker Developer", UserRole.DEVELOPER],
  ...technicians.map(([username, name]) => [username, name, UserRole.TECHNICIAN]),
];

async function seedUsers() {
  const users = await Promise.all(accounts.map(async ([username, name, role]) => ({
    username,
    name,
    role,
    email: `${username}@${domain}`,
    passwordHash: await bcrypt.hash(temporaryPassword, 12),
    status: UserStatus.ACTIVE,
  })));

  const [admin] = users;
  const mike = users.find(({ username }) => username === "mikem");

  await prisma.$transaction(async (tx) => {
    // Reuse the accounts from the original two-user seed when present.
    await tx.user.updateMany({
      where: { username: "admin", email: "admin@techtracker.example.invalid", role: UserRole.ADMIN },
      data: admin,
    });
    await tx.user.updateMany({
      where: { username: "technician", email: "technician@techtracker.example.invalid", role: UserRole.TECHNICIAN },
      data: mike,
    });

    await tx.user.createMany({ data: users, skipDuplicates: true });

    const savedUsers = await tx.user.findMany({
      where: { username: { in: users.map(({ username }) => username) } },
      select: { username: true, email: true, role: true, status: true },
    });
    const byUsername = new Map(savedUsers.map((user) => [user.username, user]));

    for (const expected of users) {
      const actual = byUsername.get(expected.username);
      if (actual?.email !== expected.email || actual.role !== expected.role || actual.status !== expected.status) {
        throw new Error(`Existing account conflicts with seed for ${expected.username}.`);
      }
    }
  }, { maxWait: 15_000, timeout: 20_000 });

  console.log(`Ready: ${technicians.length} technicians, 1 admin, 1 developer.`);
}

try {
  await seedUsers();
} finally {
  await prisma.$disconnect();
}
