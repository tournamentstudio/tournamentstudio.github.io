import { describe, expect, it } from "vitest";
import {
  completeSetScores,
  setRowsText,
  setScoreRows,
  setsWon,
  validSetRow,
} from "./set-score-rows";

describe("named set score rows", () => {
  it("preserves row and entrant order through bulk paste", () => {
    const rows = setScoreRows("21:18\r\n19:21\r\n21:16");
    expect(rows).toEqual([
      ["21", "18"],
      ["19", "21"],
      ["21", "16"],
    ]);
    expect(completeSetScores(setRowsText(rows), 2)).toEqual([
      [21, 18],
      [19, 21],
      [21, 16],
    ]);
    expect(setsWon(setRowsText(rows), 2)).toEqual([2, 1]);
  });
  it.each([
    "21:",
    ":18",
    "21:18\n:",
    "21:18\n\n21:16",
    "21:18:4",
    "-1:2",
    "Infinity:2",
    "1000000001:2",
  ])(
    "rejects incomplete or invalid input %s instead of treating blank as zero",
    (text) => {
      expect(() => completeSetScores(text, 2)).toThrow("Enter a valid score");
    },
  );
  it("counts only complete, unequal sets in the running preview", () => {
    expect(setsWon("21:18\n21:\n4:4\n3:5", 2)).toEqual([1, 1]);
  });
  it("accepts explicit zero and decimal scores within engine bounds", () => {
    expect(completeSetScores("0:1\n1.5:1\n1000000000:0", 2)).toEqual([
      [0, 1],
      [1.5, 1],
      [1e9, 0],
    ]);
    expect(validSetRow(["0", "0"], 2)).toBe(true);
  });
  it("keeps a cleared optional set table absent from the result", () => {
    expect(setScoreRows(" \n ")).toEqual([]);
    expect(completeSetScores("", 2)).toBeUndefined();
    expect(setsWon("", 2)).toEqual([0, 0]);
  });
  it("supports multi-entrant optional set evidence without assuming two sides", () => {
    expect(completeSetScores("5:8:6", 3)).toEqual([[5, 8, 6]]);
    expect(setsWon("5:8:6", 3)).toEqual([0, 1, 0]);
  });
});
