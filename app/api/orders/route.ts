import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const OrderCreateSchema = z.object({
  pharmacyId: z.string(),
  userId: z.string(),
  status: z.enum(["RECEIVED", "VALIDATED", "IN_PREPARATION", "IN_DELIVERY", "DELIVERED", "CANCELLED"]).default("RECEIVED"),
  paymentMethod: z.enum(["CASH", "MTN_MOMO", "MOOV_MONEY", "CELTIIS_CASH", "CARD", "INSURANCE_THIRD_PARTY", "PAYMENT_ON_DELIVERY"]).default("CASH"),
  paymentStatus: z.enum(["PENDING", "COMPLETED", "REFUNDED", "PARTIAL_REFUND"]).default("PENDING"),
  pickupMode: z.enum(["CLICK_COLLECT", "HOME_DELIVERY"]).default("CLICK_COLLECT"),
  deliveryAddress: z.string().optional(),
  deliveryLat: z.number().optional(),
  deliveryLng: z.number().optional(),
  deliveryFeeXof: z.number().optional(),
  estimatedDeliveryAt: z.string().optional(),
  otpCode: z.string().optional(),
  prescriptionIds: z.array(z.string()).optional(),
  lineItems: z.array(
    z.object({
      productId: z.string(),
      batchId: z.string().optional(),
      gtin: z.string().optional(),
      categoryId: z.string().optional(),
      quantity: z.number().int().positive(),
      unitPriceXof: z.number().positive(),
      costPriceXof: z.number().optional(),
      discountXof: z.number().optional(),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const body = await req.json();
    const parseResult = OrderCreateSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json({ error: parseResult.error.errors[0].message }, { status: 400 });
    }

    const data = parseResult.data;
    const { pharmacyId, userId, lineItems, ...rest } = data;

    // Calcul du total en FCFA
    const totalXof =
      lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceXof, 0) + (rest.deliveryFeeXof ?? 0);

    // Vérification du stock et de la disponibilité (principe FEFO)
    const stockChecks = await Promise.all(
      lineItems.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          include: { stockBatches: true },
        });

        if (!product) {
          throw new Error(`Produit ${item.productId} introuvable`);
        }

        const batch = product.stockBatches.find(
          (b) => b.id === item.batchId || (item.batchId && b.id === item.batchId)
        );

        if (!batch || batch.quantityAvailable < item.quantity) {
          throw new Error(`Stock insuffisant pour ${product.commercialName}`);
        }

        return { product, batch };
      })
    );

    // Créer la commande
    const order = await prisma.order.create({
      data: {
        pharmacyId,
        userId,
        status: rest.status,
        totalXof,
        paymentMethod: rest.paymentMethod,
        paymentStatus: rest.paymentStatus,
        pickupMode: rest.pickupMode,
        ...rest,
      },
      include: {
        orderLineItems: true,
      },
    });

    // Ajouter les articles de commande
    const orderItemsData = lineItems.map((item) => ({
      orderId: order.id,
      productId: item.productId,
      batchId: item.batchId,
      gtin: item.gtin,
      categoryId: item.categoryId,
      quantity: item.quantity,
      unitPriceXof: item.unitPriceXof,
      costPriceXof: item.costPriceXof,
      discountXof: item.discountXof,
      netAmountXof: item.quantity * item.unitPriceXof - (item.discountXof ?? 0),
      grossMarginXof: item.quantity * (item.unitPriceXof - (item.costPriceXof ?? 0)),
    }));

    await prisma.orderLineItem.createMany({
      data: orderItemsData,
    });

    return NextResponse.json({ success: true, orderId: order.id }, { status: 201 });
  } catch (error) {
    console.error("Erreur création commande:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur inconnue" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const searchParams = new URLSearchParams(req.url.split("?")[1] || "");
    const pharmacyId = searchParams.get("pharmacyId");
    const userId = searchParams.get("userId");
    const orderId = searchParams.get("orderId");

    if (!pharmacyId && !orderId) {
      return NextResponse.json({ error: "Paramètre pharmacyId ou orderId requis" }, { status: 400 });
    }

    if (orderId) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          orderLineItems: {
            include: {
              product: true,
              batch: true,
            },
          },
        },
      });

      if (!order) {
        return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
      }

      return NextResponse.json({ order });
    }

    const orders = await prisma.order.findMany({
      where: {
        pharmacyId,
        ...(userId && { userId }),
      },
      orderBy: { createdAt: "desc" },
      include: {
        orderLineItems: {
          include: {
            product: true,
            batch: true,
          },
        },
      },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Erreur récupération commandes:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur inconnue" }, { status: 500 });
  }
}