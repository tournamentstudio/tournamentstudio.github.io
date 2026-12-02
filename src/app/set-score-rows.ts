export function setScoreRows(text: string): string[][] {
  if (!text.trim()) return [];
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(":").map((cell) => cell.trim()));
}

export function setRowsText(rows: string[][]): string {
  return rows.map((row) => row.join(":")).join("\n");
}

export function validSetRow(row: string[], entrants: number): boolean {
  return (
    row.length === entrants &&
    row.every(
      (cell) =>
        cell.trim() !== "" &&
        Number.isFinite(Number(cell)) &&
        Number(cell) >= 0 &&
        Number(cell) <= 1e9,
    )
  );
}

export function completeSetScores(
  text: string,
  entrants: number,
): number[][] | undefined {
  const rows = setScoreRows(text);
  if (!rows.length) return undefined;
  if (rows.some((row) => !validSetRow(row, entrants)))
    throw new Error("Enter a valid score for each participant in every set.");
  return rows.map((row) => row.map(Number));
}

export function setsWon(text: string, entrants: number): number[] {
  const rows = setScoreRows(text)
    .filter((row) => validSetRow(row, entrants))
    .map((row) => row.map(Number));
  return Array.from(
    { length: entrants },
    (_, index) =>
      rows.filter(
        (row) =>
          row[index] === Math.max(...row) &&
          row.filter((value) => value === row[index]).length === 1,
      ).length,
  );
}
