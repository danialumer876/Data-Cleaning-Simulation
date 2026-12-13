export interface DataRow {
  id: number;
  name: string | null;
  age: number | null;
  salary: number | null;
  department: string | null;
  email: string | null;
  join_date: string | null;
  rating: number | null;
}

export type CellStatus = "clean" | "missing" | "duplicate" | "outlier" | "type-error" | "fixed" | "removed";

export const COLUMNS: (keyof DataRow)[] = ["id", "name", "age", "salary", "department", "email", "join_date", "rating"];

export const COLUMN_LABELS: Record<keyof DataRow, string> = {
  id: "ID",
  name: "Name",
  age: "Age",
  salary: "Salary",
  department: "Dept",
  email: "Email",
  join_date: "Join Date",
  rating: "Rating",
};

export const MESSY_DATA: DataRow[] = [
  { id: 1, name: "John Smith", age: 28, salary: 55000, department: "Sales", email: "john@corp.com", join_date: "2021-03-15", rating: 4.2 },
  { id: 2, name: "Jane Doe", age: null, salary: 62000, department: "Marketing", email: "jane@corp.com", join_date: "2021-07-22", rating: 3.8 },
  { id: 3, name: "Bob Wilson", age: 35, salary: null, department: "Sales", email: "bob@corp.com", join_date: "2020-11-01", rating: 4.5 },
  { id: 4, name: "John Smith", age: 28, salary: 55000, department: "Sales", email: "john@corp.com", join_date: "2021-03-15", rating: 4.2 },
  { id: 5, name: "Alice Chen", age: 42, salary: 95000, department: "Engineering", email: "alice@corp.com", join_date: "2019-06-10", rating: null },
  { id: 6, name: "Eve Adams", age: 23, salary: 38000, department: "Marketing", email: "not-an-email", join_date: "01/05/2022", rating: 3.1 },
  { id: 7, name: "Charlie B.", age: 55, salary: 285000, department: "Sales", email: "charlie@corp.com", join_date: "2018-09-20", rating: 4.8 },
  { id: 8, name: "Diana Rose", age: 31, salary: 48000, department: "HR", email: "diana@corp.com", join_date: "2021-08-14", rating: 4.0 },
  { id: 9, name: "Frank Lee", age: null, salary: 52000, department: "Engineering", email: "frank@corp.com", join_date: null, rating: 3.9 },
  { id: 10, name: "Grace Kim", age: 29, salary: 61000, department: "Marketing", email: "grace@corp.com", join_date: "2021-04-01", rating: -2.0 },
  { id: 11, name: "Bob Wilson", age: 35, salary: null, department: "Sales", email: "bob@corp.com", join_date: "2020-11-01", rating: 4.5 },
  { id: 12, name: "Henry Park", age: 38, salary: 72000, department: "Engineering", email: "henry@corp.com", join_date: "2020-02-28", rating: 4.3 },
  { id: 13, name: null, age: 27, salary: 45000, department: null, email: null, join_date: "2022-03-10", rating: 3.5 },
  { id: 14, name: "Iris Wang", age: 33, salary: 68000, department: "Engineering", email: "iris@corp.com", join_date: "2020-07-15", rating: 4.1 },
  { id: 15, name: "Jake Miller", age: 45, salary: 155000, department: "Sales", email: "jake@corp.com", join_date: "May 2019", rating: 4.6 },
];

// ---- Missing Value Helpers ----
export function countMissing(data: DataRow[]): number {
  let count = 0;
  for (const row of data) {
    for (const col of COLUMNS) {
      if (col === "id") continue;
      if (row[col] === null || row[col] === undefined) count++;
    }
  }
  return count;
}

export function getMissingCells(data: DataRow[]): Set<string> {
  const cells = new Set<string>();
  data.forEach((row, ri) => {
    for (const col of COLUMNS) {
      if (col === "id") continue;
      if (row[col] === null || row[col] === undefined) {
        cells.add(`${ri}-${col}`);
      }
    }
  });
  return cells;
}

export function dropRowsWithMissing(data: DataRow[]): DataRow[] {
  return data.filter(row => {
    for (const col of COLUMNS) {
      if (col === "id") continue;
      if (row[col] === null || row[col] === undefined) return false;
    }
    return true;
  });
}

function columnMean(data: DataRow[], col: "age" | "salary" | "rating"): number {
  const values = data.map(r => r[col]).filter((v): v is number => v !== null && v !== undefined);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function columnMedian(data: DataRow[], col: "age" | "salary" | "rating"): number {
  const values = data.map(r => r[col]).filter((v): v is number => v !== null && v !== undefined).sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid];
}

function columnMode(data: DataRow[], col: keyof DataRow): string | null {
  const freq: Record<string, number> = {};
  for (const row of data) {
    const v = row[col];
    if (v !== null && v !== undefined) {
      const key = String(v);
      freq[key] = (freq[key] || 0) + 1;
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [k, c] of Object.entries(freq)) {
    if (c > bestCount) { best = k; bestCount = c; }
  }
  return best;
}

export function imputeMean(data: DataRow[]): DataRow[] {
  const ageMean = Math.round(columnMean(data, "age"));
  const salaryMean = Math.round(columnMean(data, "salary"));
  const ratingMean = parseFloat(columnMean(data, "rating").toFixed(1));
  const deptMode = columnMode(data, "department") || "Unknown";
  const nameMode = "Unknown";

  return data.map(row => ({
    ...row,
    name: row.name ?? nameMode,
    age: row.age ?? ageMean,
    salary: row.salary ?? salaryMean,
    department: row.department ?? deptMode,
    email: row.email ?? "unknown@corp.com",
    join_date: row.join_date ?? "2021-01-01",
    rating: row.rating ?? ratingMean,
  }));
}

export function imputeMedian(data: DataRow[]): DataRow[] {
  const ageMedian = Math.round(columnMedian(data, "age"));
  const salaryMedian = Math.round(columnMedian(data, "salary"));
  const ratingMedian = parseFloat(columnMedian(data, "rating").toFixed(1));
  const deptMode = columnMode(data, "department") || "Unknown";

  return data.map(row => ({
    ...row,
    name: row.name ?? "Unknown",
    age: row.age ?? ageMedian,
    salary: row.salary ?? salaryMedian,
    department: row.department ?? deptMode,
    email: row.email ?? "unknown@corp.com",
    join_date: row.join_date ?? "2021-01-01",
    rating: row.rating ?? ratingMedian,
  }));
}

export function forwardFill(data: DataRow[]): DataRow[] {
  const result: DataRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const row = { ...data[i] };
    if (i > 0) {
      const prev = result[i - 1];
      if (row.name === null) row.name = prev.name;
      if (row.age === null) row.age = prev.age;
      if (row.salary === null) row.salary = prev.salary;
      if (row.department === null) row.department = prev.department;
      if (row.email === null) row.email = prev.email;
      if (row.join_date === null) row.join_date = prev.join_date;
      if (row.rating === null) row.rating = prev.rating;
    }
    result.push(row);
  }
  return result;
}

// ---- Duplicate Helpers ----
export function findDuplicateIndices(data: DataRow[]): Set<number> {
  const seen = new Map<string, number>();
  const dupes = new Set<number>();
  for (let i = 0; i < data.length; i++) {
    const key = JSON.stringify({ name: data[i].name, age: data[i].age, department: data[i].department, email: data[i].email });
    if (seen.has(key)) {
      dupes.add(i);
      dupes.add(seen.get(key)!);
    } else {
      seen.set(key, i);
    }
  }
  return dupes;
}

export function removeDuplicates(data: DataRow[]): DataRow[] {
  const seen = new Set<string>();
  return data.filter(row => {
    const key = JSON.stringify({ name: row.name, age: row.age, department: row.department, email: row.email });
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---- Outlier Helpers ----
export function computeIQR(data: DataRow[], col: "age" | "salary" | "rating"): { q1: number; q3: number; iqr: number; lower: number; upper: number } {
  const values = data.map(r => r[col]).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const q1 = values[Math.floor(values.length * 0.25)];
  const q3 = values[Math.floor(values.length * 0.75)];
  const iqr = q3 - q1;
  return { q1, q3, iqr, lower: q1 - 1.5 * iqr, upper: q3 + 1.5 * iqr };
}

export function computeZScores(data: DataRow[], col: "age" | "salary" | "rating"): { index: number; value: number; zscore: number }[] {
  const values = data.map(r => r[col]).filter((v): v is number => v !== null);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  return data.map((row, i) => {
    const v = row[col];
    if (v === null) return { index: i, value: 0, zscore: 0 };
    return { index: i, value: v, zscore: std === 0 ? 0 : (v - mean) / std };
  });
}

export function findOutlierIndicesIQR(data: DataRow[], col: "age" | "salary" | "rating"): Set<number> {
  const { lower, upper } = computeIQR(data, col);
  const outliers = new Set<number>();
  data.forEach((row, i) => {
    const v = row[col];
    if (v !== null && (v < lower || v > upper)) outliers.add(i);
  });
  return outliers;
}

export function findOutlierIndicesZScore(data: DataRow[], col: "age" | "salary" | "rating", threshold = 2): Set<number> {
  const scores = computeZScores(data, col);
  const outliers = new Set<number>();
  scores.forEach(s => {
    if (Math.abs(s.zscore) > threshold) outliers.add(s.index);
  });
  return outliers;
}

export function removeOutlierRows(data: DataRow[], outlierIndices: Set<number>): DataRow[] {
  return data.filter((_, i) => !outlierIndices.has(i));
}

export function capOutliers(data: DataRow[], col: "age" | "salary" | "rating", lower: number, upper: number): DataRow[] {
  return data.map(row => {
    const v = row[col];
    if (v === null) return row;
    const capped = Math.max(lower, Math.min(upper, v));
    return { ...row, [col]: col === "salary" ? Math.round(capped) : parseFloat(capped.toFixed(1)) };
  });
}

// ---- Type Casting Helpers ----
export function getTypeIssues(data: DataRow[]): Map<string, string> {
  const issues = new Map<string, string>();
  data.forEach((row, i) => {
    if (row.email !== null && !row.email.includes("@")) {
      issues.set(`${i}-email`, "Invalid email format");
    }
    if (row.join_date !== null) {
      const iso = /^\d{4}-\d{2}-\d{2}$/;
      if (!iso.test(row.join_date)) {
        issues.set(`${i}-join_date`, `Non-standard format: "${row.join_date}"`);
      }
    }
  });
  return issues;
}

export function fixTypes(data: DataRow[]): DataRow[] {
  return data.map(row => {
    let email = row.email;
    if (email !== null && !email.includes("@")) {
      email = null;
    }

    let join_date = row.join_date;
    if (join_date !== null) {
      const dmy = join_date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (dmy) {
        join_date = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
      }
      const monthYear = join_date.match(/^(\w+)\s+(\d{4})$/);
      if (monthYear) {
        const months: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
        const m = months[monthYear[1]] || "01";
        join_date = `${monthYear[2]}-${m}-01`;
      }
    }

    return { ...row, email, join_date };
  });
}

// ---- Normalization Helpers ----
export function minMaxNormalize(data: DataRow[], col: "age" | "salary" | "rating"): number[] {
  const values = data.map(r => r[col] ?? 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values.map(v => (v - min) / range);
}

export function zScoreStandardize(data: DataRow[], col: "age" | "salary" | "rating"): number[] {
  const values = data.map(r => r[col] ?? 0);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length) || 1;
  return values.map(v => (v - mean) / std);
}

export function applyMinMax(data: DataRow[], col: "age" | "salary" | "rating"): DataRow[] {
  const normed = minMaxNormalize(data, col);
  return data.map((row, i) => ({
    ...row,
    [col]: parseFloat(normed[i].toFixed(3)),
  }));
}

export function applyZScore(data: DataRow[], col: "age" | "salary" | "rating"): DataRow[] {
  const normed = zScoreStandardize(data, col);
  return data.map((row, i) => ({
    ...row,
    [col]: parseFloat(normed[i].toFixed(3)),
  }));
}
