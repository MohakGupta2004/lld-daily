// Practice questions. Safe to import in the browser (no hidden tests here).
export type LanguageId = 'cpp' | 'java' | 'ts';

export const LANGUAGE_IDS: { id: LanguageId; label: string }[] = [
  { id: 'cpp', label: 'C++' },
  { id: 'java', label: 'Java' },
  { id: 'ts', label: 'TypeScript' },
];

export type Question = {
  id: string;
  topicId: string;
  title: string;
  statement: string[];
  rules: string[];
  api: Record<LanguageId, string>;
  starter: Record<LanguageId, string>;
  lookFor: string[];
};

const CPP_STARTER = `#include <string>
#include <vector>

// Write only the class. Do not write main().
class Account {
public:
    Account(const std::string& owner, long long initialBalance) {
        // TODO
    }
    void deposit(long long amount) {}
    void withdraw(long long amount) {}
    void transferTo(Account& other, long long amount) {}
    long long balance() const { return 0; }
    std::string owner() const { return ""; }
    std::vector<std::string> history() const { return {}; }
};
`;

const JAVA_STARTER = `import java.util.*;

// Write only the class. Do not write main().
class Account {
    public Account(String owner, long initialBalance) {
        // TODO
    }
    public void deposit(long amount) {}
    public void withdraw(long amount) {}
    public void transferTo(Account other, long amount) {}
    public long balance() { return 0; }
    public String owner() { return ""; }
    public List<String> history() { return new ArrayList<>(); }
}
`;

const TS_STARTER = `// Write only the class. No test code needed.
class Account {
  constructor(owner: string, initialBalance: number) {
    // TODO
  }
  deposit(amount: number): void {}
  withdraw(amount: number): void {}
  transferTo(other: Account, amount: number): void {}
  balance(): number { return 0; }
  owner(): string { return ''; }
  history(): string[] { return []; }
}
`;

export const QUESTIONS: Question[] = [
  {
    id: 'account',
    topicId: 'm1-1',
    title: 'Design a safe Account class',
    statement: [
      'A payments team asks you to model a bank Account. Other engineers will call it from many places, so one bad call must never leave the object in a broken state.',
      'Implement the Account class so it enforces its own rules. This is a classic "classes and objects" interview question: it tests constructors, invariants, encapsulation, per-object state, and what you return from a getter.',
    ],
    rules: [
      'Amounts are whole numbers (for example paise). An account has an owner name and a balance.',
      'Creating an account with an empty owner or a negative opening balance is an error. An opening balance of 0 is fine.',
      'deposit(amount) and withdraw(amount) need amount > 0, otherwise it is an error. withdraw cannot take the balance below 0 (withdrawing the exact balance is allowed).',
      'An invalid call must not change anything: not the balance, not the history.',
      'history() lists successful operations in order: "DEPOSIT 100", "WITHDRAW 30". The opening balance is not recorded. Changing the list you get back must not change the account.',
      'transferTo(other, amount) moves money. The sender records "TRANSFER_OUT <amount>", the receiver records "TRANSFER_IN <amount>". If it fails, neither account changes. Transferring to the same account is an error.',
      'Two accounts must never affect each other.',
      'Signal errors by throwing an exception (any exception type).',
    ],
    api: {
      cpp: 'Account(const std::string& owner, long long initialBalance)\nvoid deposit(long long)\nvoid withdraw(long long)\nvoid transferTo(Account& other, long long)\nlong long balance() const\nstd::string owner() const\nstd::vector<std::string> history() const',
      java: 'Account(String owner, long initialBalance)\nvoid deposit(long)\nvoid withdraw(long)\nvoid transferTo(Account other, long)\nlong balance()\nString owner()\nList<String> history()',
      ts: 'constructor(owner: string, initialBalance: number)\ndeposit(amount: number): void\nwithdraw(amount: number): void\ntransferTo(other: Account, amount: number): void\nbalance(): number\nowner(): string\nhistory(): string[]',
    },
    starter: { cpp: CPP_STARTER, java: JAVA_STARTER, ts: TS_STARTER },
    lookFor: [
      'The constructor validates, so an invalid Account can never exist (class invariant).',
      'Fields are private. All changes go through methods that check the rules.',
      'No static or shared mutable state: each object owns its own data.',
      'history() returns a copy (defensive copy), not the internal list.',
      'transferTo validates everything before changing anything, so it is all-or-nothing.',
    ],
  },
];

export function questionForTopic(topicId: string): Question | undefined {
  return QUESTIONS.find(q => q.topicId === topicId);
}
