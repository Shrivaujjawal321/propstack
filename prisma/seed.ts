import { PrismaClient } from "../src/generated/prisma";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.maintenanceRequest.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.rentLedger.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.property.deleteMany();
  await prisma.landlord.deleteMany();

  // Create landlord
  const hashedPassword = await bcrypt.hash("password123", 10);
  const landlord = await prisma.landlord.create({
    data: {
      id: "landlord_1",
      email: "demo@propstack.com",
      password: hashedPassword,
      name: "Rajesh Kumar",
      phone: "+91 98765 43210",
      plan: "landlord",
    },
  });

  // Create 3 properties
  const property1 = await prisma.property.create({
    data: {
      id: "prop_1",
      landlordId: landlord.id,
      name: "Sunrise Apartments",
      address: "42, MG Road, Koramangala, Bangalore 560034",
      type: "apartment",
      units: 4,
    },
  });

  const property2 = await prisma.property.create({
    data: {
      id: "prop_2",
      landlordId: landlord.id,
      name: "Green Villa",
      address: "15, Palm Avenue, Whitefield, Bangalore 560066",
      type: "house",
      units: 1,
    },
  });

  const property3 = await prisma.property.create({
    data: {
      id: "prop_3",
      landlordId: landlord.id,
      name: "Tech Park Office",
      address: "Block C, Electronic City Phase 2, Bangalore 560100",
      type: "commercial",
      units: 2,
    },
  });

  // Create 6 tenants
  const tenant1 = await prisma.tenant.create({
    data: {
      id: "tenant_1",
      propertyId: property1.id,
      landlordId: landlord.id,
      name: "Anita Sharma",
      phone: "+91 87654 32100",
      email: "anita@example.com",
      rentAmount: 25000,
      dueDay: 5,
      leaseStart: new Date("2024-06-01"),
      leaseEnd: new Date("2025-05-31"),
      securityDeposit: 75000,
      status: "active",
    },
  });

  const tenant2 = await prisma.tenant.create({
    data: {
      id: "tenant_2",
      propertyId: property1.id,
      landlordId: landlord.id,
      name: "Vikram Patel",
      phone: "+91 76543 21000",
      email: "vikram@example.com",
      rentAmount: 22000,
      dueDay: 1,
      leaseStart: new Date("2024-03-01"),
      leaseEnd: new Date("2025-02-28"),
      securityDeposit: 66000,
      status: "active",
    },
  });

  const tenant3 = await prisma.tenant.create({
    data: {
      id: "tenant_3",
      propertyId: property1.id,
      landlordId: landlord.id,
      name: "Priya Mehta",
      phone: "+91 65432 10987",
      email: "priya@example.com",
      rentAmount: 28000,
      dueDay: 10,
      leaseStart: new Date("2024-09-01"),
      securityDeposit: 84000,
      status: "active",
    },
  });

  const tenant4 = await prisma.tenant.create({
    data: {
      id: "tenant_4",
      propertyId: property2.id,
      landlordId: landlord.id,
      name: "Suresh Reddy",
      phone: "+91 54321 09876",
      email: "suresh@example.com",
      rentAmount: 45000,
      dueDay: 1,
      leaseStart: new Date("2024-01-01"),
      leaseEnd: new Date("2025-12-31"),
      securityDeposit: 135000,
      status: "active",
    },
  });

  const tenant5 = await prisma.tenant.create({
    data: {
      id: "tenant_5",
      propertyId: property3.id,
      landlordId: landlord.id,
      name: "TechStart Solutions",
      phone: "+91 43210 98765",
      email: "admin@techstart.com",
      rentAmount: 85000,
      dueDay: 5,
      leaseStart: new Date("2024-04-01"),
      leaseEnd: new Date("2026-03-31"),
      securityDeposit: 255000,
      status: "active",
    },
  });

  const tenant6 = await prisma.tenant.create({
    data: {
      id: "tenant_6",
      propertyId: property3.id,
      landlordId: landlord.id,
      name: "DataFlow Inc",
      phone: "+91 32109 87654",
      email: "office@dataflow.in",
      rentAmount: 75000,
      dueDay: 1,
      leaseStart: new Date("2024-07-01"),
      securityDeposit: 225000,
      status: "active",
    },
  });

  // Create 18 rent ledger entries (6 months x ~3 entries each)
  const months = ["2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12"];
  const allTenants = [tenant1, tenant2, tenant3, tenant4, tenant5, tenant6];

  for (const month of months) {
    for (const tenant of allTenants) {
      const tenantStart = new Date(tenant.leaseStart);
      const monthDate = new Date(month + "-01");
      if (monthDate < tenantStart) continue;

      let status = "paid";
      let paidAmount = tenant.rentAmount;
      let paymentMode: string | null = "upi";
      let paidAt: Date | null = new Date(month + `-${String(tenant.dueDay).padStart(2, "0")}`);

      // Make some entries partial or overdue
      if (month === "2024-12" && tenant.id === "tenant_2") {
        status = "partial";
        paidAmount = 15000;
        paymentMode = "cash";
      } else if (month === "2024-12" && tenant.id === "tenant_3") {
        status = "overdue";
        paidAmount = 0;
        paymentMode = null;
        paidAt = null;
      } else if (month === "2024-11" && tenant.id === "tenant_6") {
        status = "partial";
        paidAmount = 50000;
        paymentMode = "bank";
      } else if (month === "2024-12" && tenant.id === "tenant_6") {
        status = "pending";
        paidAmount = 0;
        paymentMode = null;
        paidAt = null;
      }

      await prisma.rentLedger.create({
        data: {
          tenantId: tenant.id,
          propertyId: tenant.propertyId,
          period: month,
          expectedAmount: tenant.rentAmount,
          paidAmount,
          status,
          paidAt,
          paymentMode,
        },
      });
    }
  }

  // Create 8 maintenance requests
  await prisma.maintenanceRequest.createMany({
    data: [
      {
        propertyId: property1.id,
        tenantId: tenant1.id,
        title: "Leaking kitchen faucet",
        description: "The kitchen faucet has been dripping for the past week. Water is wasting and the sound is disruptive at night.",
        priority: "medium",
        status: "open",
        createdAt: new Date("2024-12-10"),
      },
      {
        propertyId: property1.id,
        tenantId: tenant2.id,
        title: "Broken window lock",
        description: "The lock on the bedroom window is broken. Security concern as we are on the ground floor.",
        priority: "high",
        status: "in_progress",
        createdAt: new Date("2024-12-05"),
      },
      {
        propertyId: property1.id,
        tenantId: tenant3.id,
        title: "Paint peeling in bathroom",
        description: "The ceiling paint in the bathroom is peeling off due to moisture. Need repainting.",
        priority: "low",
        status: "open",
        createdAt: new Date("2024-12-12"),
      },
      {
        propertyId: property2.id,
        tenantId: tenant4.id,
        title: "AC not cooling",
        description: "The split AC in the master bedroom is running but not cooling effectively. Might need gas refill.",
        priority: "high",
        status: "open",
        createdAt: new Date("2024-12-08"),
      },
      {
        propertyId: property2.id,
        tenantId: tenant4.id,
        title: "Garden sprinkler malfunction",
        description: "Two sprinkler heads in the front garden are not working. Lawn is drying out in patches.",
        priority: "low",
        status: "resolved",
        createdAt: new Date("2024-11-15"),
        resolvedAt: new Date("2024-11-20"),
      },
      {
        propertyId: property3.id,
        tenantId: tenant5.id,
        title: "Elevator service required",
        description: "Elevator is making unusual grinding noises. Needs immediate professional inspection.",
        priority: "urgent",
        status: "in_progress",
        createdAt: new Date("2024-12-01"),
      },
      {
        propertyId: property3.id,
        tenantId: tenant5.id,
        title: "Parking lot light out",
        description: "Three lights in the basement parking are not working. Safety hazard during evening hours.",
        priority: "medium",
        status: "open",
        createdAt: new Date("2024-12-11"),
      },
      {
        propertyId: property3.id,
        tenantId: tenant6.id,
        title: "Water pressure issue",
        description: "Water pressure on the 3rd floor has dropped significantly. All taps and washrooms affected.",
        priority: "high",
        status: "resolved",
        createdAt: new Date("2024-11-25"),
        resolvedAt: new Date("2024-12-02"),
      },
    ],
  });

  // Create 12 expenses
  await prisma.expense.createMany({
    data: [
      {
        propertyId: property1.id,
        landlordId: landlord.id,
        category: "maintenance",
        description: "Plumbing repair - common area",
        amount: 4500,
        date: new Date("2024-10-15"),
      },
      {
        propertyId: property1.id,
        landlordId: landlord.id,
        category: "utility",
        description: "Common area electricity bill - Oct",
        amount: 3200,
        date: new Date("2024-10-20"),
      },
      {
        propertyId: property1.id,
        landlordId: landlord.id,
        category: "insurance",
        description: "Building insurance premium Q4",
        amount: 18000,
        date: new Date("2024-10-01"),
      },
      {
        propertyId: property1.id,
        landlordId: landlord.id,
        category: "tax",
        description: "Property tax - H2 2024",
        amount: 32000,
        date: new Date("2024-10-05"),
      },
      {
        propertyId: property2.id,
        landlordId: landlord.id,
        category: "maintenance",
        description: "Garden landscaping service",
        amount: 8000,
        date: new Date("2024-11-10"),
      },
      {
        propertyId: property2.id,
        landlordId: landlord.id,
        category: "utility",
        description: "Water bill - Nov",
        amount: 1500,
        date: new Date("2024-11-15"),
      },
      {
        propertyId: property2.id,
        landlordId: landlord.id,
        category: "mortgage",
        description: "EMI payment - November",
        amount: 35000,
        date: new Date("2024-11-01"),
      },
      {
        propertyId: property2.id,
        landlordId: landlord.id,
        category: "tax",
        description: "Municipal tax payment",
        amount: 12000,
        date: new Date("2024-11-05"),
      },
      {
        propertyId: property3.id,
        landlordId: landlord.id,
        category: "maintenance",
        description: "Elevator annual maintenance contract",
        amount: 45000,
        date: new Date("2024-09-01"),
      },
      {
        propertyId: property3.id,
        landlordId: landlord.id,
        category: "utility",
        description: "Electricity bill - Dec",
        amount: 12500,
        date: new Date("2024-12-10"),
      },
      {
        propertyId: property3.id,
        landlordId: landlord.id,
        category: "insurance",
        description: "Commercial property insurance",
        amount: 28000,
        date: new Date("2024-08-15"),
      },
      {
        propertyId: property3.id,
        landlordId: landlord.id,
        category: "other",
        description: "Security guard service - Q4",
        amount: 36000,
        date: new Date("2024-10-01"),
      },
    ],
  });

  console.log("Seed data created successfully!");
  console.log("Login: demo@propstack.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
