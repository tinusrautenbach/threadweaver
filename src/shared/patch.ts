import { join, dirname } from "path";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";

export interface PatchResult {
  success: boolean;
  filesModified: number;
  filesCreated: number;
  errors: string[];
}

export interface ParsedPatch {
  oldPath: string;
  newPath: string;
  hunks: PatchHunk[];
  isNewFile: boolean;
  isDeletedFile: boolean;
}

export interface PatchHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: string[];
}

export function parseUnifiedDiff(patch: string): ParsedPatch[] {
  const patches: ParsedPatch[] = [];
  const lines = patch.split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("--- ") || line.startsWith("diff ")) {
      const parsed = parseSinglePatch(lines, i);
      if (parsed) {
        patches.push(parsed.patch);
        i = parsed.endIndex;
        continue;
      }
    }
    i++;
  }

  return patches;
}

function parseSinglePatch(
  lines: string[],
  startIndex: number,
): { patch: ParsedPatch; endIndex: number } | null {
  let oldPath = "";
  let newPath = "";
  let isNewFile = false;
  let isDeletedFile = false;
  const hunks: PatchHunk[] = [];

  let i = startIndex;

  while (i < lines.length && !lines[i].startsWith("@@")) {
    const line = lines[i];
    if (line.startsWith("--- ")) {
      const path = line.slice(4).split("\t")[0].trim();
      oldPath = path;
      if (path === "/dev/null") {
        isDeletedFile = true;
      }
    } else if (line.startsWith("+++ ")) {
      const path = line.slice(4).split("\t")[0].trim();
      newPath = path;
      if (path === "/dev/null") {
        isNewFile = true;
      }
    } else if (line.startsWith("new file mode")) {
      isNewFile = true;
    } else if (line.startsWith("deleted file mode")) {
      isDeletedFile = true;
    }
    i++;
  }

  if (!oldPath && !newPath) {
    return null;
  }

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("@@")) {
      const match = line.match(/@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@/);
      if (match) {
        const hunk: PatchHunk = {
          oldStart: parseInt(match[1], 10),
          oldLines: parseInt(match[2] || "1", 10),
          newStart: parseInt(match[3], 10),
          newLines: parseInt(match[4] || "1", 10),
          lines: [],
        };
        i++;
        while (
          i < lines.length &&
          !lines[i].startsWith("@@") &&
          !lines[i].startsWith("diff ") &&
          !lines[i].startsWith("--- ")
        ) {
          hunk.lines.push(lines[i]);
          i++;
        }
        hunks.push(hunk);
        continue;
      }
    }
    i++;
  }

  return {
    patch: {
      oldPath,
      newPath,
      hunks,
      isNewFile,
      isDeletedFile,
    },
    endIndex: i,
  };
}

export async function applyUnifiedDiff(
  patch: string,
  basePath: string,
): Promise<PatchResult> {
  const result: PatchResult = {
    success: true,
    filesModified: 0,
    filesCreated: 0,
    errors: [],
  };

  const patches = parseUnifiedDiff(patch);

  for (const p of patches) {
    try {
      const targetPath = join(basePath, p.newPath.replace(/^\//, ""));

      if (p.isDeletedFile) {
        if (existsSync(targetPath)) {
          const { unlinkSync } = await import("node:fs");
          unlinkSync(targetPath);
          result.filesModified++;
        }
        continue;
      }

      if (p.isNewFile || !existsSync(targetPath)) {
        const content = hunksToContent(p.hunks, null);
        ensureDir(targetPath);
        writeFileSync(targetPath, content, "utf-8");
        result.filesCreated++;
        result.filesModified++;
        continue;
      }

      const originalContent = readFileSync(targetPath, "utf-8");
      const patchedContent = applyHunks(originalContent, p.hunks);
      writeFileSync(targetPath, patchedContent, "utf-8");
      result.filesModified++;
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      result.errors.push(`Failed to apply patch to ${p.newPath}: ${error}`);
      result.success = false;
    }
  }

  return result;
}

function hunksToContent(
  hunks: PatchHunk[],
  _originalContent: string | null,
): string {
  const lines: string[] = [];
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.startsWith("+") || line.startsWith(" ")) {
        lines.push(line.slice(1));
      }
    }
  }
  return lines.join("\n") + "\n";
}

function applyHunks(originalContent: string, hunks: PatchHunk[]): string {
  const originalLines = originalContent.split("\n");
  const resultLines: string[] = [];
  let origIndex = 0;

  for (const hunk of hunks) {
    while (origIndex < hunk.oldStart - 1 && origIndex < originalLines.length) {
      resultLines.push(originalLines[origIndex]);
      origIndex++;
    }

    for (const line of hunk.lines) {
      if (line.startsWith("-")) {
        origIndex++;
      } else if (line.startsWith("+")) {
        resultLines.push(line.slice(1));
      } else if (line.startsWith(" ")) {
        resultLines.push(line.slice(1));
        origIndex++;
      }
    }
  }

  while (origIndex < originalLines.length) {
    resultLines.push(originalLines[origIndex]);
    origIndex++;
  }

  return resultLines.join("\n");
}

function ensureDir(filePath: string): void {
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export async function applyPatchAsync(
  patch: string,
  basePath: string,
): Promise<PatchResult> {
  return applyUnifiedDiff(patch, basePath);
}
