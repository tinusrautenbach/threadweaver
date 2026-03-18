export interface RuntimeCheck {
  name: string;
  required: boolean;
  check: () => Promise<{ available: boolean; version?: string; error?: string }>;
}

const checks: RuntimeCheck[] = [
  {
    name: 'Docker',
    required: true,
    check: async () => {
      try {
        const process = Bun.spawn(['docker', '--version']);
        const output = await new Response(process.stdout).text();
        const version = output.trim();
        return { available: true, version };
      } catch {
        return { available: false, error: 'Docker is not installed or not in PATH' };
      }
    },
  },
  {
    name: 'Bun',
    required: true,
    check: async () => {
      try {
        const process = Bun.spawn(['bun', '--version']);
        const output = await new Response(process.stdout).text();
        const version = output.trim();
        return { available: true, version };
      } catch {
        return { available: false, error: 'Bun is not installed or not in PATH' };
      }
    },
  },
];

export async function runPreFlightChecks(): Promise<boolean> {
  let allPassed = true;

  for (const check of checks) {
    const result = await check.check();
    
    if (result.available) {
      console.log(`[OK] ${check.name}: ${result.version}`);
    } else {
      console.error(`[FAIL] ${check.name}: ${result.error}`);
      if (check.required) {
        allPassed = false;
      }
    }
  }

  if (!allPassed) {
    console.error('\nPlease install missing dependencies and try again.');
  }

  return allPassed;
}

export function getRuntimeChecks(): RuntimeCheck[] {
  return checks;
}
