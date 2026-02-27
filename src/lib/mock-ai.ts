// Mock AI Property Assistant
// In production, these would call OpenAI/Gemini APIs

interface PropertyData {
  type: string;
  units: number;
  address: string;
  name: string;
}

interface MarketData {
  averageRent?: number;
  locality?: string;
  demandLevel?: "low" | "medium" | "high";
}

interface MaintenanceHistory {
  category: string;
  amount: number;
  date: string;
}

interface TenantApplication {
  name: string;
  email?: string;
  phone: string;
  monthlyIncome?: number;
  employmentType?: string;
  previousLandlordReference?: string;
  creditScore?: number;
  requestedRent: number;
}

export function suggestRentPrice(
  property: PropertyData,
  marketData: MarketData = {}
): {
  suggestedRent: number;
  minRent: number;
  maxRent: number;
  confidence: number;
  reasoning: string[];
} {
  // Base rent calculation by property type
  const baseRentByType: Record<string, number> = {
    apartment: 15000,
    house: 25000,
    commercial: 35000,
    other: 12000,
  };

  let baseRent = baseRentByType[property.type] || 15000;

  // Adjust for units
  baseRent *= property.units;

  // Adjust for market data
  if (marketData.averageRent) {
    baseRent = (baseRent + marketData.averageRent) / 2;
  }

  // Demand multiplier
  const demandMultiplier: Record<string, number> = {
    low: 0.85,
    medium: 1.0,
    high: 1.2,
  };
  const multiplier = demandMultiplier[marketData.demandLevel || "medium"] || 1.0;
  baseRent *= multiplier;

  // Location-based mock adjustment
  const addressLower = property.address.toLowerCase();
  if (addressLower.includes("mumbai") || addressLower.includes("delhi") || addressLower.includes("bangalore") || addressLower.includes("bengaluru")) {
    baseRent *= 1.4;
  } else if (addressLower.includes("pune") || addressLower.includes("hyderabad") || addressLower.includes("chennai")) {
    baseRent *= 1.2;
  } else if (addressLower.includes("gurgaon") || addressLower.includes("noida")) {
    baseRent *= 1.3;
  }

  const suggestedRent = Math.round(baseRent / 500) * 500;
  const minRent = Math.round(suggestedRent * 0.85 / 500) * 500;
  const maxRent = Math.round(suggestedRent * 1.15 / 500) * 500;

  const reasoning: string[] = [];
  reasoning.push(`Base rent for ${property.type} property: ${baseRentByType[property.type] || 15000}/unit`);
  reasoning.push(`Property has ${property.units} unit(s), scaling base accordingly`);
  if (marketData.demandLevel) {
    reasoning.push(`Market demand is ${marketData.demandLevel}, applying ${((multiplier - 1) * 100).toFixed(0)}% adjustment`);
  }
  if (marketData.averageRent) {
    reasoning.push(`Blended with market average rent of ${marketData.averageRent}`);
  }
  reasoning.push(`Location factor applied based on address: ${property.address}`);
  reasoning.push(`Suggested range: ${minRent} - ${maxRent} per month`);

  return {
    suggestedRent,
    minRent,
    maxRent,
    confidence: marketData.averageRent ? 0.82 : 0.65,
    reasoning,
  };
}

export function predictMaintenanceCost(
  property: PropertyData,
  history: MaintenanceHistory[] = []
): {
  predictedMonthlyCost: number;
  predictedAnnualCost: number;
  riskLevel: "low" | "medium" | "high";
  upcomingPredictions: Array<{ category: string; estimatedCost: number; likelihood: string; timeframe: string }>;
  reasoning: string[];
} {
  // Analyze historical costs
  const totalHistoricalCost = history.reduce((sum, h) => sum + h.amount, 0);
  const monthsOfHistory = history.length > 0
    ? Math.max(1, Math.ceil(
        (new Date().getTime() - new Date(history[history.length - 1]?.date || new Date()).getTime()) /
        (30 * 24 * 60 * 60 * 1000)
      ))
    : 12;

  const historicalMonthlyAvg = history.length > 0
    ? totalHistoricalCost / monthsOfHistory
    : 0;

  // Base maintenance cost per unit type
  const baseCostByType: Record<string, number> = {
    apartment: 2000,
    house: 3500,
    commercial: 5000,
    other: 2500,
  };

  const baseMonthlyCost = (baseCostByType[property.type] || 2500) * property.units;
  const predictedMonthlyCost = history.length > 0
    ? Math.round((historicalMonthlyAvg * 0.6 + baseMonthlyCost * 0.4) / 100) * 100
    : baseMonthlyCost;

  const predictedAnnualCost = predictedMonthlyCost * 12;

  // Risk assessment
  let riskLevel: "low" | "medium" | "high" = "low";
  if (historicalMonthlyAvg > baseMonthlyCost * 1.5) {
    riskLevel = "high";
  } else if (historicalMonthlyAvg > baseMonthlyCost) {
    riskLevel = "medium";
  }

  // Category frequency from history
  const categoryCount: Record<string, number> = {};
  history.forEach((h) => {
    categoryCount[h.category] = (categoryCount[h.category] || 0) + 1;
  });

  const upcomingPredictions = [
    {
      category: "Plumbing",
      estimatedCost: Math.round(predictedMonthlyCost * 0.3),
      likelihood: categoryCount["plumbing"] ? "High" : "Medium",
      timeframe: "Next 3 months",
    },
    {
      category: "Electrical",
      estimatedCost: Math.round(predictedMonthlyCost * 0.25),
      likelihood: categoryCount["electrical"] ? "High" : "Low",
      timeframe: "Next 6 months",
    },
    {
      category: "Painting & Cosmetic",
      estimatedCost: Math.round(predictedMonthlyCost * 2),
      likelihood: "Medium",
      timeframe: "Next 12 months",
    },
    {
      category: "HVAC / AC Service",
      estimatedCost: Math.round(predictedMonthlyCost * 0.5),
      likelihood: "Medium",
      timeframe: "Next 3 months",
    },
  ];

  const reasoning: string[] = [];
  reasoning.push(`Property type: ${property.type} with ${property.units} unit(s)`);
  reasoning.push(`Base maintenance estimate: ${baseMonthlyCost}/month`);
  if (history.length > 0) {
    reasoning.push(`Historical data: ${history.length} records over ~${monthsOfHistory} months`);
    reasoning.push(`Historical monthly average: ${Math.round(historicalMonthlyAvg)}`);
    reasoning.push(`Blended prediction uses 60% historical + 40% baseline`);
  } else {
    reasoning.push(`No maintenance history available; using baseline estimates`);
  }
  reasoning.push(`Maintenance risk level: ${riskLevel}`);

  return {
    predictedMonthlyCost,
    predictedAnnualCost,
    riskLevel,
    upcomingPredictions,
    reasoning,
  };
}

export function screenTenant(
  application: TenantApplication
): {
  score: number;
  rating: "excellent" | "good" | "fair" | "poor";
  approved: boolean;
  flags: string[];
  recommendations: string[];
  breakdown: Record<string, { score: number; maxScore: number; notes: string }>;
} {
  let totalScore = 0;
  const flags: string[] = [];
  const recommendations: string[] = [];

  const breakdown: Record<string, { score: number; maxScore: number; notes: string }> = {};

  // Income to rent ratio (max 30 points)
  const incomeToRentRatio = application.monthlyIncome
    ? application.monthlyIncome / application.requestedRent
    : 0;

  let incomeScore = 0;
  if (incomeToRentRatio >= 3) {
    incomeScore = 30;
  } else if (incomeToRentRatio >= 2.5) {
    incomeScore = 25;
  } else if (incomeToRentRatio >= 2) {
    incomeScore = 18;
  } else if (incomeToRentRatio > 0) {
    incomeScore = 10;
    flags.push("Rent-to-income ratio below recommended 2x threshold");
  } else {
    incomeScore = 5;
    flags.push("Income information not provided");
  }
  breakdown["Income Assessment"] = {
    score: incomeScore,
    maxScore: 30,
    notes: incomeToRentRatio > 0
      ? `Income-to-rent ratio: ${incomeToRentRatio.toFixed(1)}x`
      : "No income data provided",
  };
  totalScore += incomeScore;

  // Credit score (max 25 points)
  let creditScore = 0;
  if (application.creditScore) {
    if (application.creditScore >= 750) {
      creditScore = 25;
    } else if (application.creditScore >= 650) {
      creditScore = 20;
    } else if (application.creditScore >= 550) {
      creditScore = 12;
      flags.push("Credit score is below average");
    } else {
      creditScore = 5;
      flags.push("Low credit score - higher risk tenant");
    }
  } else {
    creditScore = 10;
    recommendations.push("Request credit score documentation for better assessment");
  }
  breakdown["Credit History"] = {
    score: creditScore,
    maxScore: 25,
    notes: application.creditScore
      ? `CIBIL score: ${application.creditScore}`
      : "Credit score not provided",
  };
  totalScore += creditScore;

  // Employment stability (max 20 points)
  let employmentScore = 0;
  const empType = application.employmentType?.toLowerCase() || "";
  if (empType === "salaried" || empType === "government") {
    employmentScore = 20;
  } else if (empType === "self-employed" || empType === "business") {
    employmentScore = 15;
  } else if (empType === "freelancer" || empType === "contract") {
    employmentScore = 10;
    recommendations.push("Consider requesting advance rent or higher security deposit");
  } else if (empType === "student") {
    employmentScore = 8;
    recommendations.push("Recommend a guarantor or parent co-signer");
  } else {
    employmentScore = 5;
    flags.push("Employment type not specified");
  }
  breakdown["Employment Stability"] = {
    score: employmentScore,
    maxScore: 20,
    notes: empType ? `Employment: ${application.employmentType}` : "Not specified",
  };
  totalScore += employmentScore;

  // References (max 15 points)
  let referenceScore = 0;
  if (application.previousLandlordReference) {
    referenceScore = 15;
  } else {
    referenceScore = 5;
    recommendations.push("Request previous landlord reference for verification");
  }
  breakdown["References"] = {
    score: referenceScore,
    maxScore: 15,
    notes: application.previousLandlordReference
      ? "Previous landlord reference provided"
      : "No reference provided",
  };
  totalScore += referenceScore;

  // Contact completeness (max 10 points)
  let contactScore = 5; // phone is always provided
  if (application.email) {
    contactScore = 10;
  } else {
    recommendations.push("Request email address for digital communication");
  }
  breakdown["Contact Information"] = {
    score: contactScore,
    maxScore: 10,
    notes: application.email ? "Full contact details" : "Email not provided",
  };
  totalScore += contactScore;

  // Determine rating and approval
  let rating: "excellent" | "good" | "fair" | "poor";
  if (totalScore >= 80) {
    rating = "excellent";
  } else if (totalScore >= 60) {
    rating = "good";
  } else if (totalScore >= 40) {
    rating = "fair";
  } else {
    rating = "poor";
  }

  const approved = totalScore >= 50;

  if (!approved) {
    flags.push("Application score below approval threshold (50/100)");
  }

  if (recommendations.length === 0) {
    recommendations.push("Tenant profile looks strong - proceed with standard lease terms");
  }

  return {
    score: totalScore,
    rating,
    approved,
    flags,
    recommendations,
    breakdown,
  };
}

export function generateLeaseClause(
  type: string,
  details: Record<string, string | number> = {}
): {
  clause: string;
  type: string;
  legalNotes: string;
} {
  const clauses: Record<string, { clause: string; legalNotes: string }> = {
    "rent-escalation": {
      clause: `RENT ESCALATION CLAUSE

The monthly rent shall be subject to an annual escalation of ${details.percentage || 10}% on each anniversary of the Lease Commencement Date. The revised rent for each subsequent year shall be calculated as follows:

Year 1: INR ${details.currentRent || "___"}/month
Year 2: INR ${Math.round(Number(details.currentRent || 0) * (1 + Number(details.percentage || 10) / 100))}/month (estimated)
Year 3: INR ${Math.round(Number(details.currentRent || 0) * Math.pow(1 + Number(details.percentage || 10) / 100, 2))}/month (estimated)

The Landlord shall provide written notice of the revised rent at least 30 days prior to the escalation date. Should the Tenant find the revised rent unacceptable, they may terminate the lease by providing 60 days written notice.`,
      legalNotes: "Rent escalation clauses are standard in India. The typical annual increase ranges from 5-10%. Ensure compliance with local Rent Control Act provisions if applicable.",
    },

    "security-deposit": {
      clause: `SECURITY DEPOSIT CLAUSE

The Tenant shall pay a refundable security deposit of INR ${details.amount || "___"} (equivalent to ${details.months || 2} month(s) rent) upon execution of this Lease Agreement.

The security deposit shall be:
1. Held by the Landlord for the duration of the tenancy
2. Used to cover any damages beyond normal wear and tear
3. Applied against unpaid rent or utility charges at the time of vacating
4. Refunded within 30 days of the Tenant vacating the premises, less any legitimate deductions

The Landlord shall provide an itemized list of any deductions made from the security deposit.`,
      legalNotes: "Security deposits typically range from 2-10 months' rent in India depending on the city. Some state laws cap the maximum deposit amount. No interest payment is mandated in most states.",
    },

    "maintenance-responsibility": {
      clause: `MAINTENANCE AND REPAIRS CLAUSE

1. LANDLORD RESPONSIBILITIES: The Landlord shall be responsible for:
   - Structural repairs (walls, roof, foundation)
   - Major plumbing and electrical systems
   - Common area maintenance
   - External painting and waterproofing

2. TENANT RESPONSIBILITIES: The Tenant shall be responsible for:
   - Minor repairs up to INR ${details.minorRepairLimit || 2000} per instance
   - Routine maintenance of fixtures and fittings
   - Keeping the premises clean and hygienic
   - Reporting major maintenance issues within 48 hours

3. EMERGENCY REPAIRS: In case of emergencies affecting habitability, the Tenant may arrange repairs up to INR ${details.emergencyLimit || 10000} and deduct the same from subsequent rent, provided photographic evidence and receipts are submitted.`,
      legalNotes: "Clearly defining maintenance responsibilities prevents disputes. The minor repair threshold and emergency limit should be mutually agreed upon.",
    },

    "termination": {
      clause: `TERMINATION AND NOTICE CLAUSE

Either party may terminate this Lease Agreement by providing ${details.noticePeriod || 2} month(s) written notice to the other party.

EARLY TERMINATION BY TENANT:
- If Tenant terminates before the lock-in period of ${details.lockInMonths || 6} months, the Tenant shall forfeit the security deposit equivalent to ${details.penaltyMonths || 1} month(s) rent as liquidated damages.

EARLY TERMINATION BY LANDLORD:
- The Landlord may terminate with ${details.noticePeriod || 2} months notice for personal use or major renovation.
- The Landlord shall refund the full security deposit within 15 days of early termination.

TERMINATION FOR CAUSE:
- Either party may terminate immediately for material breach, including but not limited to non-payment of rent for 2 consecutive months, illegal use of premises, or failure to maintain the property.`,
      legalNotes: "Lock-in periods are common and enforceable. The notice period should comply with local tenancy laws. Some states mandate minimum notice periods.",
    },

    "subletting": {
      clause: `SUBLETTING AND ASSIGNMENT CLAUSE

The Tenant shall NOT sublet, assign, or transfer the premises or any part thereof to any third party without the prior written consent of the Landlord.

Any unauthorized subletting shall constitute a material breach of this Agreement and shall entitle the Landlord to terminate the lease immediately.

In the event the Landlord consents to subletting:
1. The original Tenant remains liable for all obligations under this lease
2. The sub-tenant must be approved by the Landlord
3. The sub-lease rent shall not exceed the original lease rent
4. The sub-lease period shall not extend beyond the original lease period`,
      legalNotes: "Anti-subletting clauses are standard and enforceable. Document any approved subletting in writing to avoid future disputes.",
    },

    "pet-policy": {
      clause: `PET POLICY CLAUSE

${details.petsAllowed === "yes"
  ? `Pets ARE permitted on the premises subject to the following conditions:
1. Maximum ${details.maxPets || 1} pet(s) allowed
2. Pet deposit of INR ${details.petDeposit || 5000} (non-refundable) shall be paid
3. Tenant is responsible for any damage caused by pets
4. Pets must not create a nuisance to neighboring tenants
5. Tenant must comply with local municipal regulations regarding pet ownership
6. Dangerous or restricted breeds are not permitted`
  : `Pets are NOT permitted on the premises. This includes but is not limited to dogs, cats, birds, and reptiles. Service animals with valid documentation are exempt from this restriction.

Violation of this clause shall result in a warning for the first offense and may constitute grounds for lease termination upon repeated violation.`}`,
      legalNotes: "Pet policies should be clearly stated to avoid disputes. Service animals cannot be restricted under disability accommodation laws.",
    },
  };

  const selected = clauses[type];

  if (!selected) {
    return {
      type,
      clause: `[Custom clause for "${type}" - Please consult a legal professional to draft this specific clause based on your requirements and local laws.]`,
      legalNotes: "This clause type is not in our template library. We recommend consulting a property lawyer for custom clauses.",
    };
  }

  return {
    type,
    clause: selected.clause,
    legalNotes: selected.legalNotes,
  };
}
