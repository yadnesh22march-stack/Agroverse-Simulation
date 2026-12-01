/**
 * AgroVerse VR — Farm Economy & Commodity Market Engine
 * Simulates financial management, seed/fuel purchases, grain trading,
 * and profit & loss accounting.
 */

export class EconomySystem {
  constructor(audioManager) {
    this.audio = audioManager;
    this.money = 2500.0; // Initial working capital
    this.grainStorage = {
      wheatKg: 0,
      maizeKg: 0,
      soybeanKg: 0
    };

    this.costs = {
      fuelExpenses: 0,
      seedExpenses: 0,
      irrigationExpenses: 0
    };

    this.revenue = {
      cropSales: 0
    };

    this.onMoneyChange = null;
  }

  spendMoney(amount, category = 'misc') {
    if (this.money >= amount) {
      this.money -= amount;
      if (category === 'fuel') this.costs.fuelExpenses += amount;
      else if (category === 'seed') this.costs.seedExpenses += amount;
      else if (category === 'irrigation') this.costs.irrigationExpenses += amount;

      if (this.onMoneyChange) this.onMoneyChange(this.money);
      return true;
    }
    return false;
  }

  earn(amount) {
    this.addMoney(amount);
  }

  addMoney(amount) {
    this.money += amount;
    this.revenue.cropSales += amount;
    if (this.audio) this.audio.playSuccessFanfare();
    if (this.onMoneyChange) this.onMoneyChange(this.money);
  }

  addHarvestedGrain(cropKey, amountKg) {
    if (this.grainStorage[cropKey + 'Kg'] !== undefined) {
      this.grainStorage[cropKey + 'Kg'] += amountKg;
    }
  }

  sellGrain(cropKey, pricePerTon) {
    const key = cropKey + 'Kg';
    const amountKg = this.grainStorage[key] || 0;
    if (amountKg > 0) {
      const tons = amountKg / 1000;
      const earnings = tons * pricePerTon;
      this.grainStorage[key] = 0;
      this.addMoney(earnings);
      return { tons: tons.toFixed(2), earnings: earnings.toFixed(2) };
    }
    return null;
  }

  getFinancialStatement() {
    const totalCosts = this.costs.fuelExpenses + this.costs.seedExpenses + this.costs.irrigationExpenses;
    const netProfit = this.revenue.cropSales - totalCosts;
    return {
      balance: this.money.toFixed(2),
      fuelCost: this.costs.fuelExpenses.toFixed(2),
      seedCost: this.costs.seedExpenses.toFixed(2),
      waterCost: this.costs.irrigationExpenses.toFixed(2),
      grossRevenue: this.revenue.cropSales.toFixed(2),
      netProfit: netProfit.toFixed(2)
    };
  }
}
