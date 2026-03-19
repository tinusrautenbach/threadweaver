import type { TokenUsage, CostEstimate } from "../../shared/types.js";

/**
 * Pricing per 1K tokens for various models
 * Prices are in USD
 */
export const MODEL_PRICING: Record<string, { input: number; output: number }> =
  {
    // Anthropic Claude models
    "claude-3-5-sonnet": { input: 0.003, output: 0.015 },
    "claude-3-5-sonnet-20241022": { input: 0.003, output: 0.015 },
    "claude-3-opus": { input: 0.015, output: 0.075 },
    "claude-3-sonnet": { input: 0.003, output: 0.015 },
    "claude-3-haiku": { input: 0.00025, output: 0.00125 },
    "claude-3-haiku-20240307": { input: 0.00025, output: 0.00125 },

    // OpenAI GPT models
    "gpt-4o": { input: 0.0025, output: 0.01 },
    "gpt-4o-mini": { input: 0.00015, output: 0.0006 },
    "gpt-4-turbo": { input: 0.01, output: 0.03 },
    "gpt-4": { input: 0.03, output: 0.06 },
    "gpt-3.5-turbo": { input: 0.0005, output: 0.0015 },

    // Default fallback
    default: { input: 0.003, output: 0.015 },
  };

/**
 * Estimate token count from text
 * Rough approximation: ~4 characters per token on average
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Calculate cost based on token usage and model
 */
export function calculateCost(
  tokenUsage: TokenUsage,
  model: string,
): CostEstimate {
  const pricing = MODEL_PRICING[model] || MODEL_PRICING.default;

  const inputCost = (tokenUsage.input_tokens / 1000) * pricing.input;
  const outputCost = (tokenUsage.output_tokens / 1000) * pricing.output;

  return {
    input_cost: Math.round(inputCost * 1000000) / 1000000,
    output_cost: Math.round(outputCost * 1000000) / 1000000,
    total_cost: Math.round((inputCost + outputCost) * 1000000) / 1000000,
    currency: "USD",
  };
}

/**
 * Create token usage from input and output text
 */
export function createTokenUsage(
  inputText: string,
  outputText: string,
): TokenUsage {
  const input_tokens = estimateTokens(inputText);
  const output_tokens = estimateTokens(outputText);

  return {
    input_tokens,
    output_tokens,
    total_tokens: input_tokens + output_tokens,
  };
}

/**
 * Aggregate token usage from multiple results
 */
export function aggregateTokenUsage(usages: TokenUsage[]): TokenUsage {
  return usages.reduce(
    (acc, usage) => ({
      input_tokens: acc.input_tokens + usage.input_tokens,
      output_tokens: acc.output_tokens + usage.output_tokens,
      total_tokens: acc.total_tokens + usage.total_tokens,
    }),
    { input_tokens: 0, output_tokens: 0, total_tokens: 0 },
  );
}

/**
 * Aggregate costs from multiple results
 */
export function aggregateCosts(costs: CostEstimate[]): CostEstimate {
  return costs.reduce(
    (acc, cost) => ({
      input_cost: acc.input_cost + cost.input_cost,
      output_cost: acc.output_cost + cost.output_cost,
      total_cost: acc.total_cost + cost.total_cost,
      currency: "USD" as const,
    }),
    { input_cost: 0, output_cost: 0, total_cost: 0, currency: "USD" },
  );
}

/**
 * Format cost as human-readable string
 */
export function formatCost(cost: number): string {
  if (cost < 0.01) {
    return `$${(cost * 100).toFixed(2)}¢`;
  }
  return `$${cost.toFixed(4)}`;
}

/**
 * Format token count with commas
 */
export function formatTokens(tokens: number): string {
  return tokens.toLocaleString();
}

/**
 * Get pricing info for a model
 */
export function getModelPricing(model: string): {
  input: number;
  output: number;
} {
  return MODEL_PRICING[model] || MODEL_PRICING.default;
}
