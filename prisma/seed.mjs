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
  ...technicians.map(({ username, name, departmentId, title = "Tech" }) => [username, name, UserRole.TECHNICIAN, departmentId, title]),
];

async function seedUsers() {
  const users = await Promise.all(accounts.map(async ([username, name, role, departmentId, title]) => ({
    username,
    name,
    role,
    email: `${username}@${domain}`,
    passwordHash: await bcrypt.hash(temporaryPassword, 12),
    status: UserStatus.ACTIVE,
    departmentId,
    title,
  })));

  const [admin] = users;
  const mike = users.find(({ username }) => username === "mikem");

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
    const newUsers = users.map((user) => ({
      ...user,
      departmentId: departmentIds.has(user.departmentId) ? user.departmentId : null,
    }));

    // Reuse the accounts from the original two-user seed when present.
    await tx.user.updateMany({
      where: { username: "admin", email: "admin@techtracker.example.invalid", role: UserRole.ADMIN },
      data: admin,
    });
    await tx.user.updateMany({
      where: { username: "technician", email: "technician@techtracker.example.invalid", role: UserRole.TECHNICIAN },
      data: newUsers.find(({ username }) => username === mike.username),
    });

    await tx.user.createMany({ data: newUsers, skipDuplicates: true });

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
