export class Wallet {
  private cash: number;
  private checkpointCash = 0;

  constructor(cash = 0) {
    this.cash = Math.max(0, cash);
  }

  get amount(): number {
    return this.cash;
  }

  add(amount: number): void {
    if (amount > 0) this.cash += Math.round(amount);
  }

  spend(amount: number): boolean {
    if (amount < 0 || this.cash < amount) return false;
    this.cash -= amount;
    return true;
  }

  checkpoint(): void {
    this.checkpointCash = this.cash;
  }

  rollback(): void {
    this.cash = this.checkpointCash;
  }

  syncFromSave(cash: number): void {
    this.cash = Math.max(0, cash);
    this.checkpointCash = this.cash;
  }
}
