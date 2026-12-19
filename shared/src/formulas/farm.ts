export interface BatchKpiInput {
  initialHeadCount: number;
  soldHeadCount: number;
  deadHeadCount: number;
  totalEntryWeightKg: number;
  totalSoldWeightKg: number;
  totalFeedConsumedKg: number;
  averageDaysOnFeed: number;
  totalOperatingCostThb: number;
}

export interface BatchKpiResult {
  totalWeightGainKg: number;
  fcr: number | null;
  adgKgPerDay: number | null;
  mortalityRatePct: number;
  survivalRatePct: number;
  costPerSoldHeadThb: number | null;
  costPerKgSoldThb: number | null;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateBatchKpis(input: BatchKpiInput): BatchKpiResult {
  const totalWeightGainKg = Math.max(0, input.totalSoldWeightKg - input.totalEntryWeightKg);
  const fcr =
    totalWeightGainKg > 0 ? round2(input.totalFeedConsumedKg / totalWeightGainKg) : null;

  const avgEntryWeight =
    input.initialHeadCount > 0 ? input.totalEntryWeightKg / input.initialHeadCount : 0;
  const avgSoldWeight =
    input.soldHeadCount > 0 ? input.totalSoldWeightKg / input.soldHeadCount : 0;
  const adgKgPerDay =
    input.averageDaysOnFeed > 0 && avgSoldWeight > avgEntryWeight
      ? round2((avgSoldWeight - avgEntryWeight) / input.averageDaysOnFeed)
      : null;

  const mortalityRatePct =
    input.initialHeadCount > 0
      ? round2((input.deadHeadCount / input.initialHeadCount) * 100)
      : 0;
  const survivalRatePct = round2(Math.max(0, 100 - mortalityRatePct));

  const costPerSoldHeadThb =
    input.soldHeadCount > 0 ? round2(input.totalOperatingCostThb / input.soldHeadCount) : null;
  const costPerKgSoldThb =
    input.totalSoldWeightKg > 0
      ? round2(input.totalOperatingCostThb / input.totalSoldWeightKg)
      : null;

  return {
    totalWeightGainKg: round2(totalWeightGainKg),
    fcr,
    adgKgPerDay,
    mortalityRatePct,
    survivalRatePct,
    costPerSoldHeadThb,
    costPerKgSoldThb,
  };
}

export interface LoanWaterfallInput {
  grossSaleRevenueThb: number;
  totalOperatingCostThb: number;
  dueInstallmentsAmountThb: number;
  reserveTargetForUpcomingThb: number;
  existingReservePoolThb?: number;
}

export interface LoanWaterfallResult {
  operatingProfitThb: number;
  cashAvailableForDebtThb: number;
  paidTowardDueInstallmentsThb: number;
  remainingDueShortfallThb: number;
  allocatedToReservePoolThb: number;
  newReservePoolBalanceThb: number;
  netDistributableProfitThb: number;
}

/**
 * Post-sale bank loan deduction waterfall:
 * 1) Deduct operating costs from gross sales revenue
 * 2) Pay due/overdue fixed monthly or quarterly bank installments
 * 3) Allocate remaining cash to Loan Reserve Pool up to upcoming target
 * 4) Remainder is net distributable profit
 */
export function calculatePostSaleLoanWaterfall(input: LoanWaterfallInput): LoanWaterfallResult {
  const existingReserve = Math.max(0, input.existingReservePoolThb ?? 0);
  const operatingProfitThb = round2(input.grossSaleRevenueThb - input.totalOperatingCostThb);
  const cashAvailableForDebtThb = Math.max(0, operatingProfitThb);

  const dueAmount = Math.max(0, input.dueInstallmentsAmountThb);
  const paidTowardDueInstallmentsThb = round2(Math.min(cashAvailableForDebtThb, dueAmount));
  const remainingDueShortfallThb = round2(Math.max(0, dueAmount - paidTowardDueInstallmentsThb));

  const afterDueCash = Math.max(0, cashAvailableForDebtThb - paidTowardDueInstallmentsThb);
  const reserveGap = Math.max(0, input.reserveTargetForUpcomingThb - existingReserve);
  const allocatedToReservePoolThb = round2(Math.min(afterDueCash, reserveGap));
  const newReservePoolBalanceThb = round2(existingReserve + allocatedToReservePoolThb);

  const netDistributableProfitThb = round2(
    operatingProfitThb - paidTowardDueInstallmentsThb - allocatedToReservePoolThb
  );

  return {
    operatingProfitThb,
    cashAvailableForDebtThb,
    paidTowardDueInstallmentsThb,
    remainingDueShortfallThb,
    allocatedToReservePoolThb,
    newReservePoolBalanceThb,
    netDistributableProfitThb,
  };
}

export interface StaffPayrollInput {
  payType: 'MONTHLY' | 'DAILY';
  baseRateThb: number; // Monthly salary or daily wage
  daysWorked?: number;
  overtimePayThb?: number;
  advanceDeductionThb?: number;
  soldHeadCountForBonus?: number;
  bonusPerSoldHeadThb?: number;
  responsibilitySharePct?: number; // 0-100, default 100
  kpiBonusThb?: number; // Extra tiered bonus for FCR / survival target
}

export interface StaffPayrollResult {
  basePayThb: number;
  overtimePayThb: number;
  perHeadBonusThb: number;
  kpiBonusThb: number;
  grossPayThb: number;
  deductionsThb: number;
  netPayThb: number;
}

export function calculateStaffPayroll(input: StaffPayrollInput): StaffPayrollResult {
  const basePayThb =
    input.payType === 'MONTHLY'
      ? round2(input.baseRateThb)
      : round2(input.baseRateThb * Math.max(0, input.daysWorked ?? 0));

  const overtimePayThb = round2(Math.max(0, input.overtimePayThb ?? 0));
  const shareRatio = Math.min(100, Math.max(0, input.responsibilitySharePct ?? 100)) / 100;
  const perHeadBonusThb = round2(
    Math.max(0, input.soldHeadCountForBonus ?? 0) *
      Math.max(0, input.bonusPerSoldHeadThb ?? 0) *
      shareRatio
  );
  const kpiBonusThb = round2(Math.max(0, input.kpiBonusThb ?? 0) * shareRatio);

  const grossPayThb = round2(basePayThb + overtimePayThb + perHeadBonusThb + kpiBonusThb);
  const deductionsThb = round2(Math.max(0, input.advanceDeductionThb ?? 0));
  const netPayThb = round2(Math.max(0, grossPayThb - deductionsThb));

  return {
    basePayThb,
    overtimePayThb,
    perHeadBonusThb,
    kpiBonusThb,
    grossPayThb,
    deductionsThb,
    netPayThb,
  };
}

