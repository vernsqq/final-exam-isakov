class Account {
  constructor(owner, balance = 0, overdraftLimit = 100) {
    this.owner = owner;
    this.balance = balance;
    this.overdraftLimit = overdraftLimit; // special rule: down to -100
    this.history = [];
  }
  _log(kind, amount) {
    this.history.push({ kind, amount, balanceAfter: this.balance });
  }
  deposit(amount) {
    if (!(amount > 0)) throw new Error("Amount must be positive");
    this.balance += amount;
    this._log("deposit", amount);
    return this.balance;
  }
  withdraw(amount) {
    if (!(amount > 0)) throw new Error("Amount must be positive");
    if (this.balance - amount < -this.overdraftLimit)
      throw new Error("Overdraft limit exceeded");
    this.balance -= amount;
    this._log("withdraw", amount);
    return this.balance;
  }
}

class SavingsAccount extends Account {
  constructor(owner, balance = 0, rate = 0.05, fee = 1) {
    super(owner, balance, 0);   // savings: no overdraft
    this.rate = rate;
    this.fee = fee;
  }
  withdraw(amount) {
    if (!(amount > 0)) throw new Error("Amount must be positive");
    if (this.balance - amount - this.fee < 0)
      throw new Error("Not enough funds (fee 1 included)");
    this.balance -= amount + this.fee;
    this._log("withdraw", amount);
    this._log("fee", this.fee);
    return this.balance;
  }
  addInterest() {
    const interest = Math.round(this.balance * this.rate * 100) / 100;
    this.balance += interest;
    this._log("interest", interest);
    return this.balance;
  }
}

if (typeof module !== "undefined") module.exports = { Account, SavingsAccount };
