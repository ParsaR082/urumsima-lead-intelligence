import prisma from "@/lib/db/prisma";

async function main() {
  const zed = await prisma.opportunity.findFirst({
    where: { title: { contains: "Zed Industries" } },
    include: { projectListing: true },
  });
  console.log("Zed desc:", zed?.projectListing?.fullDescription);

  const better = await prisma.opportunity.findFirst({
    where: { title: { contains: "Better Stack" } },
    include: { projectListing: true },
  });
  console.log("Better Stack desc:", better?.projectListing?.fullDescription);
}

main().catch(console.error).finally(() => prisma.$disconnect());

