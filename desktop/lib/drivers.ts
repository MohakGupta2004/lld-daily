// Hidden test drivers. Server only. Never import this in a client component.
import type { LanguageId } from './questions';

const CPP_PRELUDE = `#include <iostream>
#include <string>
#include <vector>
#include <stdexcept>
#include <exception>
#include <map>
#include <unordered_map>
#include <algorithm>
#include <memory>
#include <sstream>
#include <cstdint>
`;

const CPP_ACCOUNT = `
typedef std::vector<std::string> Strs;
template <class F> void test(const std::string& name, F f) {
  try { std::cout << (f() ? "PASS " : "FAIL ") << name << "\\n"; }
  catch (const std::exception& e) { std::cout << "FAIL " << name << " | threw: " << e.what() << "\\n"; }
  catch (...) { std::cout << "FAIL " << name << " | threw unknown error\\n"; }
}
template <class F> bool throws(F f) { try { f(); } catch (...) { return true; } return false; }
int main() {
  test("constructor stores owner and balance", [] { Account a("Asha", 100); return a.balance() == 100 && a.owner() == "Asha"; });
  test("deposit and withdraw update balance", [] { Account a("Asha", 100); a.deposit(50); a.withdraw(30); return a.balance() == 120; });
  test("constructor rejects negative balance and empty owner", [] {
    bool ok = throws([] { Account a("Asha", -1); }) && throws([] { Account a("", 10); });
    Account zero("Zed", 0);
    return ok && zero.balance() == 0;
  });
  test("rejects zero or negative amounts without changing state", [] {
    Account a("Asha", 100);
    bool ok = throws([&] { a.deposit(0); }) && throws([&] { a.deposit(-5); }) && throws([&] { a.withdraw(0); }) && throws([&] { a.withdraw(-1); });
    return ok && a.balance() == 100 && a.history().empty();
  });
  test("rejects overdraft without changing state", [] {
    Account a("Asha", 100);
    bool ok = throws([&] { a.withdraw(101); });
    if (!ok || a.balance() != 100 || !a.history().empty()) return false;
    a.withdraw(100);
    return a.balance() == 0;
  });
  test("accounts do not share state", [] {
    Account a("A", 100); Account b("B", 50);
    a.deposit(10);
    return a.balance() == 110 && b.balance() == 50 && b.owner() == "B" && b.history().empty();
  });
  test("history is recorded in order, failed operations are not", [] {
    Account a("Asha", 100);
    a.deposit(100);
    try { a.withdraw(1000); } catch (...) {}
    a.withdraw(30);
    return a.history() == Strs{"DEPOSIT 100", "WITHDRAW 30"};
  });
  test("history() does not expose internal state", [] {
    Account a("Asha", 100);
    a.deposit(10);
    Strs h = a.history();
    h.push_back("HACK");
    return a.history() == Strs{"DEPOSIT 10"};
  });
  test("transfer moves money and records both sides", [] {
    Account a("A", 100); Account b("B", 50);
    a.transferTo(b, 40);
    return a.balance() == 60 && b.balance() == 90 && a.history() == Strs{"TRANSFER_OUT 40"} && b.history() == Strs{"TRANSFER_IN 40"};
  });
  test("failed transfer changes nothing on either account", [] {
    Account a("A", 100); Account b("B", 50);
    bool ok = throws([&] { a.transferTo(b, 500); });
    return ok && a.balance() == 100 && b.balance() == 50 && a.history().empty() && b.history().empty();
  });
  test("transfer to the same account is rejected", [] {
    Account a("A", 100);
    bool ok = throws([&] { a.transferTo(a, 10); });
    return ok && a.balance() == 100 && a.history().empty();
  });
  return 0;
}
`;

const JAVA_ACCOUNT = `import java.util.*;

public class Main {
  interface Check { boolean run() throws Exception; }
  interface Action { void run() throws Exception; }
  static void test(String name, Check c) {
    try { System.out.println((c.run() ? "PASS " : "FAIL ") + name); }
    catch (Throwable e) { System.out.println("FAIL " + name + " | threw: " + e); }
  }
  static boolean throwsError(Action a) { try { a.run(); } catch (Throwable t) { return true; } return false; }
  static List<String> list(String... items) { return new ArrayList<>(Arrays.asList(items)); }

  public static void main(String[] args) {
    test("constructor stores owner and balance", () -> { Account a = new Account("Asha", 100); return a.balance() == 100 && a.owner().equals("Asha"); });
    test("deposit and withdraw update balance", () -> { Account a = new Account("Asha", 100); a.deposit(50); a.withdraw(30); return a.balance() == 120; });
    test("constructor rejects negative balance and empty owner", () -> {
      boolean ok = throwsError(() -> new Account("Asha", -1)) && throwsError(() -> new Account("", 10));
      Account zero = new Account("Zed", 0);
      return ok && zero.balance() == 0;
    });
    test("rejects zero or negative amounts without changing state", () -> {
      Account a = new Account("Asha", 100);
      boolean ok = throwsError(() -> a.deposit(0)) && throwsError(() -> a.deposit(-5)) && throwsError(() -> a.withdraw(0)) && throwsError(() -> a.withdraw(-1));
      return ok && a.balance() == 100 && a.history().isEmpty();
    });
    test("rejects overdraft without changing state", () -> {
      Account a = new Account("Asha", 100);
      boolean ok = throwsError(() -> a.withdraw(101));
      if (!ok || a.balance() != 100 || !a.history().isEmpty()) return false;
      a.withdraw(100);
      return a.balance() == 0;
    });
    test("accounts do not share state", () -> {
      Account a = new Account("A", 100); Account b = new Account("B", 50);
      a.deposit(10);
      return a.balance() == 110 && b.balance() == 50 && b.owner().equals("B") && b.history().isEmpty();
    });
    test("history is recorded in order, failed operations are not", () -> {
      Account a = new Account("Asha", 100);
      a.deposit(100);
      try { a.withdraw(1000); } catch (Exception e) {}
      a.withdraw(30);
      return a.history().equals(list("DEPOSIT 100", "WITHDRAW 30"));
    });
    test("history() does not expose internal state", () -> {
      Account a = new Account("Asha", 100);
      a.deposit(10);
      List<String> h = a.history();
      try { h.add("HACK"); } catch (Exception e) {}
      return a.history().equals(list("DEPOSIT 10"));
    });
    test("transfer moves money and records both sides", () -> {
      Account a = new Account("A", 100); Account b = new Account("B", 50);
      a.transferTo(b, 40);
      return a.balance() == 60 && b.balance() == 90 && a.history().equals(list("TRANSFER_OUT 40")) && b.history().equals(list("TRANSFER_IN 40"));
    });
    test("failed transfer changes nothing on either account", () -> {
      Account a = new Account("A", 100); Account b = new Account("B", 50);
      boolean ok = throwsError(() -> a.transferTo(b, 500));
      return ok && a.balance() == 100 && b.balance() == 50 && a.history().isEmpty() && b.history().isEmpty();
    });
    test("transfer to the same account is rejected", () -> {
      Account a = new Account("A", 100);
      boolean ok = throwsError(() -> a.transferTo(a, 10));
      return ok && a.balance() == 100 && a.history().isEmpty();
    });
  }
}
`;

const TS_ACCOUNT = `
function test(name: string, fn: () => boolean): void {
  try { console.log((fn() ? 'PASS ' : 'FAIL ') + name); }
  catch (e) { console.log('FAIL ' + name + ' | threw: ' + e); }
}
function throwsError(fn: () => void): boolean {
  try { fn(); } catch (e) { return true; }
  return false;
}
function same(a: string[], b: string[]): boolean { return JSON.stringify(a) === JSON.stringify(b); }

test('constructor stores owner and balance', () => { const a = new Account('Asha', 100); return a.balance() === 100 && a.owner() === 'Asha'; });
test('deposit and withdraw update balance', () => { const a = new Account('Asha', 100); a.deposit(50); a.withdraw(30); return a.balance() === 120; });
test('constructor rejects negative balance and empty owner', () => {
  const ok = throwsError(() => new Account('Asha', -1)) && throwsError(() => new Account('', 10));
  const zero = new Account('Zed', 0);
  return ok && zero.balance() === 0;
});
test('rejects zero or negative amounts without changing state', () => {
  const a = new Account('Asha', 100);
  const ok = throwsError(() => a.deposit(0)) && throwsError(() => a.deposit(-5)) && throwsError(() => a.withdraw(0)) && throwsError(() => a.withdraw(-1));
  return ok && a.balance() === 100 && a.history().length === 0;
});
test('rejects overdraft without changing state', () => {
  const a = new Account('Asha', 100);
  const ok = throwsError(() => a.withdraw(101));
  if (!ok || a.balance() !== 100 || a.history().length !== 0) return false;
  a.withdraw(100);
  return a.balance() === 0;
});
test('accounts do not share state', () => {
  const a = new Account('A', 100); const b = new Account('B', 50);
  a.deposit(10);
  return a.balance() === 110 && b.balance() === 50 && b.owner() === 'B' && b.history().length === 0;
});
test('history is recorded in order, failed operations are not', () => {
  const a = new Account('Asha', 100);
  a.deposit(100);
  try { a.withdraw(1000); } catch (e) {}
  a.withdraw(30);
  return same(a.history(), ['DEPOSIT 100', 'WITHDRAW 30']);
});
test('history() does not expose internal state', () => {
  const a = new Account('Asha', 100);
  a.deposit(10);
  const h = a.history();
  try { h.push('HACK'); } catch (e) {}
  return same(a.history(), ['DEPOSIT 10']);
});
test('transfer moves money and records both sides', () => {
  const a = new Account('A', 100); const b = new Account('B', 50);
  a.transferTo(b, 40);
  return a.balance() === 60 && b.balance() === 90 && same(a.history(), ['TRANSFER_OUT 40']) && same(b.history(), ['TRANSFER_IN 40']);
});
test('failed transfer changes nothing on either account', () => {
  const a = new Account('A', 100); const b = new Account('B', 50);
  const ok = throwsError(() => a.transferTo(b, 500));
  return ok && a.balance() === 100 && b.balance() === 50 && a.history().length === 0 && b.history().length === 0;
});
test('transfer to the same account is rejected', () => {
  const a = new Account('A', 100);
  const ok = throwsError(() => a.transferTo(a, 10));
  return ok && a.balance() === 100 && a.history().length === 0;
});
`;

export type Driver = { cppPrelude: string; cppMain: string; javaMain: string; tsMain: string };

const DRIVERS: Record<string, Driver> = {
  account: { cppPrelude: CPP_PRELUDE, cppMain: CPP_ACCOUNT, javaMain: JAVA_ACCOUNT, tsMain: TS_ACCOUNT },
};

export function driverFor(questionId: string): Driver | undefined {
  return DRIVERS[questionId];
}

export type { LanguageId };
