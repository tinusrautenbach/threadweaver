export interface ParsedPatch {
  files: PatchFile[];
}

export interface PatchFile {
  path: string;
  hunks: PatchHunk[];
}

export interface PatchHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  content: string;
}

export function parsePatch(patch: string): ParsedPatch {
  const files: PatchFile[] = [];
  const fileBlocks = patch.split(/^(?=diff --git)/m);

  for (const block of fileBlocks) {
    if (!block.trim()) continue;

    const pathMatch = block.match(/^\+\+\+ b\/(.+)$/m);
    if (!pathMatch) continue;

    const path = pathMatch[1];
    const hunks: PatchHunk[] = [];

    const hunkMatches = block.matchAll(/^@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@/gm);
    for (const match of hunkMatches) {
      const oldStart = parseInt(match[1], 10);
      const oldLines = match[2] ? parseInt(match[2], 10) : 1;
      const newStart = parseInt(match[3], 10);
      const newLines = match[4] ? parseInt(match[4], 10) : 1;

      hunks.push({
        oldStart,
        oldLines,
        newStart,
        newLines,
        content: '',
      });
    }

    if (hunks.length > 0) {
      files.push({ path, hunks });
    }
  }

  return { files };
}

export function extractFiles(patch: string): string[] {
  const files: string[] = [];
  const matches = patch.matchAll(/^\+\+\+ b\/(.+)$/gm);

  for (const match of matches) {
    files.push(match[1]);
  }

  return files;
}

export function isValidPatch(patch: string): boolean {
  if (!patch || patch.trim() === '') {
    return false;
  }

  const hasDiff = patch.includes('diff --git');
  const hasIndex = patch.includes('index ');
  const hasHunk = patch.includes('@@');

  return hasDiff || hasIndex || hasHunk;
}

export function filterPatchForFile(patch: string, filePath: string): string {
  const lines = patch.split('\n');
  const filtered: string[] = [];
  let inFile = false;

  for (const line of lines) {
    if (line.startsWith('diff --git')) {
      inFile = line.includes(filePath);
    }

    if (inFile || line.startsWith('diff --git')) {
      filtered.push(line);
    }
  }

  return filtered.join('\n');
}
