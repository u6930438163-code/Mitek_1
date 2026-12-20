import type { A97OmegaConversationTurn } from './a97OmegaNonStatisticalModel';

const PARTITION_TOTAL = 97;
const MAX_HISTORY_TURNS = 40;
const MAX_TURN_LENGTH = 2_000;

export function partitionMessage(message: string): {
  tokens: string[];
  partition: { x: number; s: number; y: number };
} {
  const tokens = message.match(/[\p{L}\p{N}]+/gu) ?? [];
  const uniqueCount = new Set(tokens.map((token) => token.toLocaleLowerCase())).size;
  const x = Math.min(uniqueCount, PARTITION_TOTAL);
  return {
    tokens,
    partition: { x, s: PARTITION_TOTAL, y: PARTITION_TOTAL - x },
  };
}

export function prepareA101(
  message: string,
  turns: ReadonlyArray<A97OmegaConversationTurn>
): { partition: { x: number; s: number; y: number }; history: A97OmegaConversationTurn[] } {
  const { partition } = partitionMessage(message);
  const history = turns
    .slice(-MAX_HISTORY_TURNS)
    .filter(
      (turn) =>
        turn &&
        ['user', 'assistant', 'nikola', 'system'].includes(turn.role) &&
        typeof turn.content === 'string'
    )
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, MAX_TURN_LENGTH) }));
  return { partition, history };
}

export function isChatCheck(message: string): boolean {
  return /\b(?:sprawd[zź]|testuj|przetestuj)\b.*\b(?:czat|chat)\b|\b(?:czat|chat)\b.*\b(?:check|test)\b/i.test(
    message
  );
}
