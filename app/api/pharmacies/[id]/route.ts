import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const pharmacy = await prisma.pharmacy.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        city: true,
        status: true,
        phone: true,
      },
    });

    if (!pharmacy) {
      return NextResponse.json({ error: "Pharmacie introuvable" }, { status: 404 });
    }

    return NextResponse.json(pharmacy);
  } catch (error) {
    console.error("Erreur GET /api/pharmacies/[id]:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération de la pharmacie" },
      { status: 500 }
    );
  }
}
