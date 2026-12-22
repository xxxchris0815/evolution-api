import { createHash } from 'crypto';

export function normalizePollEncKey(pollEncKey: unknown): Buffer | null {
  if (!pollEncKey) return null;

  let key: Buffer | null = null;

  if (typeof pollEncKey === 'string') {
    key = Buffer.from(pollEncKey, 'base64');
  } else if (Buffer.isBuffer(pollEncKey)) {
    key = pollEncKey;
  } else if (
    typeof pollEncKey === 'object' &&
    pollEncKey !== null &&
    (pollEncKey as { type?: string }).type === 'Buffer'
  ) {
    const data = (pollEncKey as { data?: number[] }).data;
    if (Array.isArray(data)) {
      key = Buffer.from(data);
    }
  } else if (pollEncKey instanceof Uint8Array) {
    key = Buffer.from(pollEncKey);
  }

  if (!key) return null;

  if (key.length === 44) {
    return Buffer.from(key.toString('utf8'), 'base64');
  }

  return key;
}

export function hashPollOption(optionName: string): Buffer {
  return createHash('sha256').update(optionName).digest();
}

function selectedMatchesHash(selected: unknown, hash: Buffer): boolean {
  if (Buffer.isBuffer(selected)) {
    return Buffer.compare(selected, hash) === 0;
  }
  if (selected instanceof Uint8Array) {
    return Buffer.compare(Buffer.from(selected), hash) === 0;
  }
  if (typeof selected === 'string') {
    try {
      return Buffer.compare(Buffer.from(selected, 'base64'), hash) === 0;
    } catch {
      return false;
    }
  }
  if (typeof selected === 'object' && selected !== null && (selected as { type?: string }).type === 'Buffer') {
    const data = (selected as { data?: number[] }).data;
    if (Array.isArray(data)) {
      return Buffer.compare(Buffer.from(data), hash) === 0;
    }
  }
  return false;
}

export function optionNamesFromPollSelection(
  pollOptions: Array<{ optionName?: string }>,
  selectedOptions: unknown[],
): string[] {
  if (!selectedOptions?.length) return [];

  if (
    typeof selectedOptions[0] === 'string' &&
    pollOptions.some((option) => option.optionName === selectedOptions[0])
  ) {
    return selectedOptions.filter((option): option is string => typeof option === 'string');
  }

  return pollOptions
    .filter((option) => {
      if (!option.optionName) return false;
      const hash = hashPollOption(option.optionName);
      return selectedOptions.some((selected) => selectedMatchesHash(selected, hash));
    })
    .map((option) => option.optionName as string);
}
