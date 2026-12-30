import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const CatalogueQuerySchema = z.object({
  pharmacyId: z.string(),
  category: z.string().optional(),
  stock: z.string().optional(),
  prescription: z.string().optional(),
  sort: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const parseResult = CatalogueQuerySchema.safeParse({
      pharmacyId: searchParams.get("pharmacyId"),
      category: searchParams.get("category") || undefined,
      stock: searchParams.get("stock") || undefined,
      prescription: searchParams.get("prescription") || undefined,
      sort: searchParams.get("sort") || undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }

    const { pharmacyId, category, stock, prescription, sort } = parseResult.data;

    const products = await prisma.product.findMany({
      where: {
        pharmacyId,
        ...(category ? { category } : {}),
        ...(prescription === "true"
          ? { prescriptionRequired: true }
          : prescription === "false"
            ? { prescriptionRequired: false }
            : {}),
      },
      include: {
        stockBatches: {
          select: {
            quantityAvailable: true,
            status: true,
          },
        },
      },
    });

    // Map vers la forme attendue par le frontend, avec calcul du statut de stock
    // à partir des lots (principe FEFO : seuls les lots ACTIVE/NEAR_EXPIRY comptent)
    const mapped = products.map((p) => {
      const validBatches = p.stockBatches.filter(
        (b) => b.status === "ACTIVE" || b.status === "NEAR_EXPIRY"
      );
      const totalAvailable = validBatches.reduce((sum, b) => sum + b.quantityAvailable, 0);

      let stockStatus = p.stockStatus;
      if (totalAvailable === 0) stockStatus = "OUT_OF_STOCK";
      else if (totalAvailable <= 10) stockStatus = "LOW_STOCK";
      else stockStatus = "IN_STOCK";

      return {
        id: p.id,
        commercialName: p.commercialName,
        dci: p.dci,
        dosage: p.dosage,
        form: p.form,
        gtin: p.gtin,
        category: p.category,
        prescriptionRequired: p.prescriptionRequired,
        indicativePriceXof: p.indicativePriceXof,
        abmedTraceable: p.abmedTraceable,
        sobapsTraceable: p.sobapsTraceable,
        stockStatus,
        lastUpdatedAt: p.lastUpdatedAt,
        stockBatches: p.stockBatches.map((b) => ({
          quantityAvailable: b.quantityAvailable,
          status: b.status,
        })),
      };
    });

    // Tri côté serveur si demandé
    mapped.sort((a, b) => {
      if (sort === "price_asc") {
        const pa = a.indicativePriceXof ?? Infinity;
        const pb = b.indicativePriceXof ?? Infinity;
        return pa - pb;
      }
      if (sort === "price_desc") {
        const pa = a.indicativePriceXof ?? -Infinity;
        const pb = b.indicativePriceXof ?? -Infinity;
        return pb - pa;
      }
      // name_asc par défaut
      return a.commercialName.localeCompare(b.commercialName, "fr");
    });

    // Filtrage par statut de stock (après calcul)
    let filtered = mapped;
    if (stock === "IN_STOCK") {
      filtered = mapped.filter((p) => p.stockStatus === "IN_STOCK");
    } else if (stock === "LOW_STOCK") {
      filtered = mapped.filter((p) => p.stockStatus === "LOW_STOCK");
    } else if (stock === "OUT_OF_STOCK") {
      filtered = mapped.filter((p) => p.stockStatus === "OUT_OF_STOCK");
    }

    return NextResponse.json(filtered);
  } catch (error) {
    console.error("Erreur GET /api/catalogue:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du catalogue" },
      { status: 500 }
    );
  }
}
