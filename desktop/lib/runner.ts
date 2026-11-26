// Server only. Compiles and runs submitted code on THIS machine.
import { spawn } from 'child_process';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import ts from 'typescript';
import { driverFor } from './drivers';
import type { LanguageId } from './questions';

const MAX_CODE_CHARS = 50000;
const MAX_OUTPUT_CHARS = 20000;
const COMPILE_TIMEOUT_MS = 60000;
const RUN_TIMEOUT_MS = 10000;

export type TestResult = { name: string; passed: boolean; detail: string };
export type RunResult = {
  status: 'ok' | 'compile_error' | 'runtime_error' | 'timeout' | 'bad_request';
  tests: TestResult[];
  output: string;
};

type Step = { code: number | null; out: string; timedOut: boolean };

function runStep(command: string, args: string[], cwd: string, timeoutMs: number): Promise<Step> {
  return new Promise(resolve => {
    const child = spawn(command, args, { cwd: cwd });
    let out = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    function collect(chunk: Buffer) {
      if (out.length < MAX_OUTPUT_CHARS) out += chunk.toString();
    }
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('error', err => {
      clearTimeout(timer);
      resolve({ code: 1, out: 'Could not start ' + command + ': ' + err.message, timedOut: false });
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code: code, out: out, timedOut: timedOut });
    });
  });
}

function parseTests(output: string): TestResult[] {
  const tests: TestResult[] = [];
  for (const line of output.split('\n')) {
    if (line.startsWith('PASS ')) {
      tests.push({ name: line.slice(5).trim(), passed: true, detail: '' });
    } else if (line.startsWith('FAIL ')) {
      const text = line.slice(5);
      const split = text.indexOf(' | ');
      const name = split >= 0 ? text.slice(0, split) : text;
      const detail = split >= 0 ? text.slice(split + 3) : '';
      tests.push({ name: name.trim(), passed: false, detail: detail.trim() });
    }
  }
  return tests;
}

function finish(step: Step): RunResult {
  if (step.timedOut) {
    return { status: 'timeout', tests: parseTests(step.out), output: 'Time limit exceeded (' + RUN_TIMEOUT_MS / 1000 + 's). Check for infinite loops.' };
  }
  const tests = parseTests(step.out);
  if (tests.length === 0) {
    return { status: 'runtime_error', tests: [], output: step.out || 'The program printed nothing.' };
  }
  return { status: 'ok', tests: tests, output: '' };
}

export async function runSubmission(questionId: string, language: LanguageId, code: string): Promise<RunResult> {
  const driver = driverFor(questionId);
  if (!driver) return { status: 'bad_request', tests: [], output: 'Unknown question.' };
  if (code.length > MAX_CODE_CHARS) return { status: 'bad_request', tests: [], output: 'Code is too long.' };

  const dir = await mkdtemp(path.join(tmpdir(), 'lld-run-'));
  try {
    if (language === 'cpp') return await runCpp(dir, code, driver.cppPrelude, driver.cppMain);
    if (language === 'java') return await runJava(dir, code, driver.javaMain);
    if (language === 'ts') return await runTs(dir, code, driver.tsMain);
    return { status: 'bad_request', tests: [], output: 'Unsupported language.' };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function runCpp(dir: string, code: string, prelude: string, main: string): Promise<RunResult> {
  await writeFile(path.join(dir, 'main.cpp'), prelude + '\n' + code + '\n' + main);
  const compile = await runStep('g++', ['-std=c++17', '-O1', '-o', 'prog', 'main.cpp'], dir, COMPILE_TIMEOUT_MS);
  if (compile.code !== 0) return { status: 'compile_error', tests: [], output: compile.out };
  return finish(await runStep('./prog', [], dir, RUN_TIMEOUT_MS));
}

async function runJava(dir: string, code: string, main: string): Promise<RunResult> {
  await writeFile(path.join(dir, 'Account.java'), code);
  await writeFile(path.join(dir, 'Main.java'), main);
  const compile = await runStep('javac', ['-d', '.', 'Account.java', 'Main.java'], dir, COMPILE_TIMEOUT_MS);
  if (compile.code !== 0) return { status: 'compile_error', tests: [], output: compile.out };
  return finish(await runStep('java', ['-cp', '.', 'Main'], dir, RUN_TIMEOUT_MS));
}

async function runTs(dir: string, code: string, main: string): Promise<RunResult> {
  const compiled = ts.transpileModule(code + '\n' + main, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true,
  });
  const syntaxErrors = (compiled.diagnostics || []).map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
  if (syntaxErrors.length > 0) return { status: 'compile_error', tests: [], output: syntaxErrors.join('\n') };
  await writeFile(path.join(dir, 'main.js'), compiled.outputText);
  return finish(await runStep('node', ['main.js'], dir, RUN_TIMEOUT_MS));
}
