import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PharmacyStatus } from "@prisma/client";

async function getOrCreateDefaultPharmacy() {
  let pharmacy = await prisma.pharmacy.findFirst();
  if (!pharmacy) {
    pharmacy = await prisma.pharmacy.create({
      data: {
        name: "PharmacieOS",
        city: "Cotonou",
        status: PharmacyStatus.OPEN,
        pharmacyHours: {
          create: Array.from({ length: 7 }, (_, i) => ({
            dayOfWeek: i + 1,
            openTime: "08:30",
            closeTime: "19:00",
            isClosed: false,
          })),
        },
      },
      include: { pharmacyHours: true, pharmacyExceptions: true },
    });
  }
  return pharmacy;
}

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    let pharmacy: any = null;

    if (session?.user) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
          pharmacy: {
            include: {
              pharmacyHours: true,
              pharmacyExceptions: true,
            },
          },
        },
      });
      pharmacy = user?.pharmacy ?? null;
    }

    if (!pharmacy) {
      pharmacy = await getOrCreateDefaultPharmacy();
      pharmacy = await prisma.pharmacy.findUnique({
        where: { id: pharmacy.id },
        include: { pharmacyHours: true, pharmacyExceptions: true },
      });
    }

    return NextResponse.json(pharmacy);
  } catch (error) {
    console.error("Erreur GET /api/officine/statut:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du statut de l'officine" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await req.json();
    const { status, statusMessage, reopeningAt, gardeStartAt, gardeEndAt, pharmacyHours } = body;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { pharmacyId: true, role: true },
    });

    const pharmacyId = user?.pharmacyId;
    if (!pharmacyId) {
      return NextResponse.json(
        { error: "Aucune officine associée à cet utilisateur" },
        { status: 404 }
      );
    }

    const data: Record<string, unknown> = {};
    if (status !== undefined) {
      data.status = status;
      data.statusUpdatedAt = new Date();
    }
    if (statusMessage !== undefined) {
      data.statusMessage = statusMessage;
    }
    if (reopeningAt !== undefined) {
      data.reopeningAt = reopeningAt ? new Date(reopeningAt) : null;
    }
    if (gardeStartAt !== undefined) {
      data.gardeStartAt = gardeStartAt ? new Date(gardeStartAt) : null;
    }
    if (gardeEndAt !== undefined) {
      data.gardeEndAt = gardeEndAt ? new Date(gardeEndAt) : null;
    }

    const pharmacy = await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data,
    });

    if (Array.isArray(pharmacyHours)) {
      await prisma.pharmacyHours.deleteMany({ where: { pharmacyId } });
      await prisma.pharmacyHours.createMany({
        data: pharmacyHours.map((h: any) => ({
          pharmacyId,
          dayOfWeek: Number(h.dayOfWeek),
          openTime: h.openTime ?? null,
          closeTime: h.closeTime ?? null,
          isClosed: !!h.isClosed,
        })),
      });
    }

    return NextResponse.json(pharmacy);
  } catch (error) {
    console.error("Erreur PATCH /api/officine/statut:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du statut de l'officine" },
      { status: 500 }
    );
  }
}
