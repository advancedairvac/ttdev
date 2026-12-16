import "dotenv/config";
import bcrypt from "bcryptjs";

import { technicianDepartments } from "../src/config/technician-departments.mjs";
import { UserRole, UserStatus } from "../src/generated/prisma/enums.ts";
import { prisma } from "../src/lib/prisma.js";

const domain = "advancedairvac.com";
const temporaryPassword = "1234";

const technicians = technicianDepartments.flatMap(({ id, technicians }) =>
  technicians.map((technician) => ({ ...technician, departmentId: id })),
);

const accounts = [
  ["admin", "Tech Tracker Admin", UserRole.ADMIN],
  ["developer", "Tech Tracker Developer", UserRole.DEVELOPER],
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
  const mike = technicians.find(({ username }) => username === "mikem");

  await prisma.$transaction(async (tx) => {
    await tx.department.createMany({
      data: technicianDepartments.map(({ id, label }) => {
        const name = label.replace(/ Dept\.$/, "");
        return { id, name, nameKey: name.toLowerCase() };
      }),
      skipDuplicates: true,
    });
    const departments = await tx.department.findMany({ select: { id: true } });
    const departmentIds = new Set(departments.map(({ id }) => id));


    // Reuse the accounts from the original two-user seed when present.
    await tx.user.updateMany({
      where: { username: "admin", email: "admin@techtracker.example.invalid", role: UserRole.ADMIN },
      data: admin,
    });
    await tx.user.updateMany({
      where: { username: "technician", email: "technician@techtracker.example.invalid", role: UserRole.TECHNICIAN },
      data: { name: mike.name, title: mike.title, departmentId: departmentIds.has(mike.departmentId) ? mike.departmentId : null,
        email: null, username: null, passwordHash: null, sessionVersion: { increment: 1 } },
    });

    await tx.user.createMany({ data: users, skipDuplicates: true });
    for (const { name, title = "Tech", departmentId } of technicians) {
      const existing = await tx.user.findFirst({ where: { name }, select: { id: true } });
      if (!existing) {
        await tx.user.create({ data: { name, title, role: UserRole.TECHNICIAN, status: UserStatus.ACTIVE,
          departmentId: departmentIds.has(departmentId) ? departmentId : null } });
      }
    }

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
