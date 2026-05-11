import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./client.js", () => ({ callLLM: vi.fn(), MODEL: "test-model" }));
vi.mock("./assessment-log.js", () => ({ logLLMCall: vi.fn() }));

import { callLLM } from "./client.js";
import { logLLMCall } from "./assessment-log.js";
import { structureWithRetry } from "./pipeline.js";

const callLLMMock = vi.mocked(callLLM);
const logLLMCallMock = vi.mocked(logLLMCall);

const successParser = (data: unknown) => ({ success: true as const, data: data as string });
const failParser = (_: unknown) => ({
  success: false as const,
  error: { flatten: () => ({ fieldErrors: {}, formErrors: ["invalid"] }) },
});

const baseOptions = {
  promptBuilder: (p: string) => `prompt: ${p}`,
  initialPromptParams: "initial",
  retryPromptParams: (fb: string) => `retry: ${fb}`,
  queryId: "q1",
  errorMessage: "structuring failed",
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("structureWithRetry", () => {
  it("returns parsed data when first attempt succeeds", async () => {
    callLLMMock.mockResolvedValueOnce({ data: "result", completionTokens: 50 });

    const result = await structureWithRetry({ ...baseOptions, parser: successParser });

    expect(result).toBe("result");
    expect(callLLMMock).toHaveBeenCalledOnce();
    expect(callLLMMock).toHaveBeenCalledWith("prompt: initial");
  });

  it("logs with initialCompletenessScore of 1 by default on first success", async () => {
    callLLMMock.mockResolvedValueOnce({ data: "result", completionTokens: 50 });

    await structureWithRetry({ ...baseOptions, parser: successParser });

    expect(logLLMCallMock).toHaveBeenCalledWith(
      expect.objectContaining({ completenessScore: 1, queryId: "q1" }),
    );
  });

  it("retries with retryPromptParams when first parse fails", async () => {
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockResolvedValueOnce({ data: "good", completionTokens: 30 });

    const retryPromptParams = vi.fn((fb: string) => `retry: ${fb}`);

    const result = await structureWithRetry({
      ...baseOptions,
      parser: (data) => (data === "good" ? successParser(data) : failParser(data)),
      retryPromptParams,
    });

    expect(result).toBe("good");
    expect(callLLMMock).toHaveBeenCalledTimes(2);
    expect(retryPromptParams).toHaveBeenCalledWith(expect.any(String));
  });

  it("logs with retryCompletenessScore of 0.5 by default on successful retry", async () => {
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockResolvedValueOnce({ data: "good", completionTokens: 30 });

    await structureWithRetry({
      ...baseOptions,
      parser: (data) => (data === "good" ? successParser(data) : failParser(data)),
    });

    expect(logLLMCallMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ completenessScore: 0.5 }),
    );
  });

  it("throws with errorMessage when both attempts fail", async () => {
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockResolvedValueOnce({ data: "also bad", completionTokens: 20 });

    await expect(
      structureWithRetry({ ...baseOptions, parser: failParser }),
    ).rejects.toThrow("structuring failed");
  });

  it("passes feedback from failed parse to retryPromptParams", async () => {
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockResolvedValueOnce({ data: "good", completionTokens: 30 });

    const retryPromptParams = vi.fn().mockReturnValue("retry prompt");

    await structureWithRetry({
      ...baseOptions,
      parser: (data) => (data === "good" ? successParser(data) : failParser(data)),
      retryPromptParams,
    });

    const feedbackArg = retryPromptParams.mock.calls[0][0];
    expect(feedbackArg).toContain("invalid");
  });

  it("uses custom initialCompletenessScore when first attempt succeeds", async () => {
    callLLMMock.mockResolvedValueOnce({ data: "good", completionTokens: 30 });

    await structureWithRetry({
      ...baseOptions,
      parser: successParser,
      initialCompletenessScore: 0.8,
    });

    expect(logLLMCallMock).toHaveBeenCalledWith(
      expect.objectContaining({ completenessScore: 0.8 }),
    );
  });

  it("uses custom retryCompletenessScore when retry succeeds", async () => {
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockResolvedValueOnce({ data: "good", completionTokens: 30 });

    await structureWithRetry({
      ...baseOptions,
      parser: (data) => (data === "good" ? successParser(data) : failParser(data)),
      retryCompletenessScore: 0.3,
    });

    expect(logLLMCallMock).toHaveBeenCalledWith(
      expect.objectContaining({ completenessScore: 0.3 }),
    );
  });

  it("propagates an error thrown by callLLM on the first attempt", async () => {
    const sdkError = new Error("ResponseValidationError: Response validation failed");
    callLLMMock.mockRejectedValueOnce(sdkError);

    await expect(
      structureWithRetry({ ...baseOptions, parser: successParser }),
    ).rejects.toThrow("ResponseValidationError");

    expect(callLLMMock).toHaveBeenCalledOnce();
  });

  it("propagates an error thrown by callLLM on the retry attempt", async () => {
    const sdkError = new Error("ResponseValidationError: Response validation failed");
    callLLMMock
      .mockResolvedValueOnce({ data: "bad", completionTokens: 20 })
      .mockRejectedValueOnce(sdkError);

    await expect(
      structureWithRetry({ ...baseOptions, parser: failParser }),
    ).rejects.toThrow("ResponseValidationError");

    expect(callLLMMock).toHaveBeenCalledTimes(2);
  });
});
