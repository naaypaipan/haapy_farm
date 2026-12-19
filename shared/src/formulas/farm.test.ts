import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBatchKpis,
  calculatePostSaleLoanWaterfall,
  calculateStaffPayroll,
} from './farm.js';

describe('Happy Farm shared formulas', () => {
  it('calculates FCR, ADG, mortality, and unit costs accurately', () => {
    const result = calculateBatchKpis({
      initialHeadCount: 100,
      soldHeadCount: 96,
      deadHeadCount: 4,
      totalEntryWeightKg: 1500, // avg 15 kg
      totalSoldWeightKg: 10560, // avg 110 kg
      totalFeedConsumedKg: 23556,
      averageDaysOnFeed: 120,
      totalOperatingCostThb: 580800,
    });

    assert.equal(result.totalWeightGainKg, 9060);
    assert.equal(result.fcr, 2.6);
    assert.equal(result.adgKgPerDay, 0.79);
    assert.equal(result.mortalityRatePct, 4);
    assert.equal(result.survivalRatePct, 96);
    assert.equal(result.costPerSoldHeadThb, 6050);
    assert.equal(result.costPerKgSoldThb, 55);
  });

  it('calculates post-sale bank loan deduction and reserve pool waterfall', () => {
    const result = calculatePostSaleLoanWaterfall({
      grossSaleRevenueThb: 850000,
      totalOperatingCostThb: 600000,
      dueInstallmentsAmountThb: 90000,
      reserveTargetForUpcomingThb: 60000,
      existingReservePoolThb: 10000,
    });

    assert.equal(result.operatingProfitThb, 250000);
    assert.equal(result.paidTowardDueInstallmentsThb, 90000);
    assert.equal(result.remainingDueShortfallThb, 0);
    assert.equal(result.allocatedToReservePoolThb, 50000);
    assert.equal(result.newReservePoolBalanceThb, 60000);
    assert.equal(result.netDistributableProfitThb, 110000);
  });

  it('calculates automated staff payroll with daily wage and batch bonus', () => {
    const result = calculateStaffPayroll({
      payType: 'DAILY',
      baseRateThb: 400,
      daysWorked: 26,
      overtimePayThb: 600,
      advanceDeductionThb: 1000,
      soldHeadCountForBonus: 200,
      bonusPerSoldHeadThb: 25,
      responsibilitySharePct: 50,
      kpiBonusThb: 2000,
    });

    assert.equal(result.basePayThb, 10400);
    assert.equal(result.perHeadBonusThb, 2500);
    assert.equal(result.kpiBonusThb, 1000);
    assert.equal(result.grossPayThb, 14500);
    assert.equal(result.netPayThb, 13500);
  });
});

