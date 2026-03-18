import { extractFiles, isValidPatch, filterPatchForFile } from './parser.js';

export interface ApplyResult {
  success: boolean;
  appliedFiles: string[];
  errors: string[];
}

export async function applyPatch(patch: string, workspacePath: string): Promise<ApplyResult> {
  const errors: string[] = [];
  const appliedFiles: string[] = [];

  if (!isValidPatch(patch)) {
    return {
      success: false,
      appliedFiles: [],
      errors: ['Invalid patch format'],
    };
  }

  const files = extractFiles(patch);

  for (const file of files) {
    try {
      const filePatch = filterPatchForFile(patch, file);
      const targetPath = `${workspacePath}/${file}`;

      const fileContent = await Bun.file(targetPath).text();
      const patchedContent = await applyPatchToContent(fileContent, filePatch);

      await Bun.write(targetPath, patchedContent);
      appliedFiles.push(file);
    } catch (error) {
      errors.push(`Failed to apply patch to ${file}: ${error}`);
    }
  }

  return {
    success: errors.length === 0,
    appliedFiles,
    errors,
  };
}

export async function applyPatchToContent(
  originalContent: string,
  patch: string
): Promise<string> {
  const lines = originalContent.split('\n');
  const patchLines = patch.split('\n');

  let lineIndex = 0;
  const resultLines: string[] = [];

  for (const patchLine of patchLines) {
    if (patchLine.startsWith('@@')) {
      const match = patchLine.match(/@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@/);
      if (!match) continue;

      lineIndex = parseInt(match[1], 10) - 1;
      continue;
    }

    if (patchLine.startsWith('+') && !patchLine.startsWith('+++')) {
      resultLines.push(patchLine.slice(1));
    } else if (patchLine.startsWith('-') && !patchLine.startsWith('---')) {
      lineIndex++;
    } else if (!patchLine.startsWith('+++') && !patchLine.startsWith('diff') && !patchLine.startsWith('index')) {
      if (lineIndex < lines.length) {
        resultLines.push(lines[lineIndex]);
      }
      lineIndex++;
    }
  }

  while (lineIndex < lines.length) {
    resultLines.push(lines[lineIndex]);
    lineIndex++;
  }

  return resultLines.join('\n');
}

export async function previewPatch(
  patch: string,
  workspacePath: string
): Promise<Map<string, string>> {
  const previews = new Map<string, string>();
  const files = extractFiles(patch);

  for (const file of files) {
    try {
      const filePatch = filterPatchForFile(patch, file);
      const targetPath = `${workspacePath}/${file}`;

      const fileContent = await Bun.file(targetPath).text();
      const patchedContent = await applyPatchToContent(fileContent, filePatch);

      previews.set(file, patchedContent);
    } catch {
      previews.set(file, '(file does not exist)');
    }
  }

  return previews;
}
