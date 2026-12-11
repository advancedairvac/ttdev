"use server";

import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

export async function prepareTechnicianInvite(_previousState, formData) {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const name = String(formData.get("name") ?? "").trim().slice(0, 101);
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 255);
  const values = { name, email };
  const errors = {};

  if (!name || name.length > 100) errors.name = "Enter a name with up to 100 characters.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (Object.keys(errors).length) return { values, errors };

  const duplicate = "That email is already in use.";

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) return { values, error: duplicate };

    await prisma.user.create({
      data: { ...values, role: "TECHNICIAN", status: "INVITED" },
      select: { id: true },
    });
    return { success: "Invitation saved as pending. Email delivery is not configured." };
  } catch (error) {
    if (error?.code === "P2002") return { values, error: duplicate };

    recordServerError("/dashboard/technicians/new", "Technician invitation could not be saved");
    return { values, error: "Unable to save the invitation. Please try again." };
  }
}
