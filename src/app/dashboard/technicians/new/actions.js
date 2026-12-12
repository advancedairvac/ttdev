"use server";

import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";

export async function prepareTechnicianInvite(_previousState, formData) {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const { values, errors } = readTechnicianFields(formData);
  if (Object.keys(errors).length) return { values, errors };

  const duplicate = "That email is already in use.";

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: values.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) return { values, error: duplicate };

    await prisma.user.create({
      data: { ...values, title: values.title || null, role: "TECHNICIAN", status: "INVITED" },
      select: { id: true },
    });
    return { success: "Invitation saved as pending. Email delivery is not configured." };
  } catch (error) {
    if (error?.code === "P2002") return { values, error: duplicate };

    recordServerError("/dashboard/technicians/new", "Technician invitation could not be saved");
    return { values, error: "Unable to save the invitation. Please try again." };
  }
}
