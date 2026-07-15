import { describe, expect, it } from "vitest";
import { DispatchResultModel } from "../src/models/dispatch-result.js";

describe("models/dispatch-result.ts", () => {
  describe("constructor", () => {
    it("should wrap the result object", () => {
      const result = new DispatchResultModel({
        output: "test output",
        exitCode: 0,
        elapsed: 5000,
      });
      expect(result).toBeDefined();
    });
  });

  describe("output", () => {
    it("should return the raw output", () => {
      const result = new DispatchResultModel({
        output: "test output",
        exitCode: 0,
        elapsed: 5000,
      });
      expect(result.output).toBe("test output");
    });

    it("should return empty string for empty output", () => {
      const result = new DispatchResultModel({
        output: "",
        exitCode: 0,
        elapsed: 0,
      });
      expect(result.output).toBe("");
    });
  });

  describe("exitCode", () => {
    it("should return exit code 0 for success", () => {
      const result = new DispatchResultModel({
        output: "ok",
        exitCode: 0,
        elapsed: 1000,
      });
      expect(result.exitCode).toBe(0);
    });

    it("should return exit code 1 for error", () => {
      const result = new DispatchResultModel({
        output: "error",
        exitCode: 1,
        elapsed: 1000,
      });
      expect(result.exitCode).toBe(1);
    });
  });

  describe("elapsed", () => {
    it("should return elapsed time", () => {
      const result = new DispatchResultModel({
        output: "ok",
        exitCode: 0,
        elapsed: 1234,
      });
      expect(result.elapsed).toBe(1234);
    });
  });

  describe("summary", () => {
    it("should include done status for exit code 0", () => {
      const result = new DispatchResultModel({
        output: "test output",
        exitCode: 0,
        elapsed: 5000,
      });
      expect(result.summary).toContain("done");
    });

    it("should include error status for non-zero exit code", () => {
      const result = new DispatchResultModel({
        output: "error",
        exitCode: 1,
        elapsed: 5000,
      });
      expect(result.summary).toContain("error");
    });

    it("should include elapsed time", () => {
      const result = new DispatchResultModel({
        output: "test output",
        exitCode: 0,
        elapsed: 5000,
      });
      expect(result.summary).toContain("5s");
    });
  });

  describe("formattedOutput", () => {
    it("should return unmodified output when short", () => {
      const short = "a".repeat(100);
      const result = new DispatchResultModel({
        output: short,
        exitCode: 0,
        elapsed: 0,
      });
      expect(result.formattedOutput).toBe(short);
    });

    it("should truncate output when long", () => {
      const long = "a".repeat(10000);
      const result = new DispatchResultModel({
        output: long,
        exitCode: 0,
        elapsed: 0,
      });
      expect(result.formattedOutput).toContain("[truncated]");
      expect(result.formattedOutput.length).toBeLessThan(long.length);
    });
  });

  describe("status", () => {
    it("should return done for exit code 0", () => {
      const result = new DispatchResultModel({
        output: "ok",
        exitCode: 0,
        elapsed: 0,
      });
      expect(result.status).toBe("done");
    });

    it("should return error for exit code 1", () => {
      const result = new DispatchResultModel({
        output: "error",
        exitCode: 1,
        elapsed: 0,
      });
      expect(result.status).toBe("error");
    });
  });
});
