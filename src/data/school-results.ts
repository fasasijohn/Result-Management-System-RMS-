export const SUBJECTS = [
  { id: "math", name: "Mathematics", short: "Math" },
  { id: "english", name: "English Studies", short: "English" },
  { id: "science", name: "Basic Science", short: "Science" },
  { id: "social", name: "Social Studies", short: "Social" },
  { id: "civic", name: "Civic Education", short: "Civic" },
] as const;

export type SubjectId = (typeof SUBJECTS)[number]["id"];
export type Mark = number | null | "absent";
export type Student = {
  id: string;
  name: string;
  admission: string;
  scores: Record<SubjectId, [Mark, Mark, Mark]>;
};

export const INITIAL_STUDENTS: Student[] = [
  { id: "001", name: "Adewale, Chiamaka", admission: "GM/001", scores: { math: [18, 16, 44], english: [17, 18, 49], science: [16, 15, 48], social: [17, 18, 51], civic: [19, 17, 52] } },
  { id: "002", name: "Bello, Ibrahim", admission: "GM/002", scores: { math: [15, 14, 38], english: [15, 16, 42], science: [14, 16, 44], social: [16, 16, 43], civic: [16, 15, 41] } },
  { id: "003", name: "Okoro, Ngozi", admission: "GM/003", scores: { math: [17, 16, 39.4], english: [16, 16, 43], science: [18, 15, 45], social: [15, 16, 43], civic: [16, 17, 45] } },
  { id: "004", name: "Adebayo, Tunde", admission: "GM/004", scores: { math: [15, 17, 40.4], english: [18, 17, 48], science: [15, 15, 42], social: [17, 16, 44], civic: [15, 16, 41] } },
  { id: "005", name: "Eze, Somtochukwu", admission: "GM/005", scores: { math: [16, 17, "absent"], english: [15, 16, 42], science: [17, 15, 45], social: [15, 18, 43], civic: [16, 16, 45] } },
  { id: "006", name: "Garba, Fatima", admission: "GM/006", scores: { math: [15, 15, 42], english: [18, 17, 47], science: [17, 18, 49], social: [18, 16, 48], civic: [19, 17, 51] } },
  { id: "007", name: "Okafor, Emeka", admission: "GM/007", scores: { math: [13, null, 40], english: [15, 16, 42], science: [16, 16, 45], social: [16, 15, 43], civic: [17, 16, 46] } },
  { id: "008", name: "Sule, Blessing", admission: "GM/008", scores: { math: [14, 15, 39], english: [17, 18, 48], science: [16, 15, 44], social: [17, 18, 48], civic: [18, 17, 50] } },
  { id: "009", name: "Yusuf, Halima", admission: "GM/009", scores: { math: [14, 14, 42], english: [19, 18, 53], science: [18, 16, 49], social: [18, 17, 50], civic: [17, 18, 49] } },
  { id: "010", name: "Nwosu, Kelechi", admission: "GM/010", scores: { math: [15, 14, 39], english: [15, 15, 40], science: [14, 15, 39], social: [16, 15, 40], civic: [15, 16, 41] } },
  { id: "011", name: "Aliyu, Musa", admission: "GM/011", scores: { math: [16, 15, 40], english: [16, 15, 41], science: [16, 17, null], social: [17, 15, 43], civic: [16, 16, 44] } },
  { id: "012", name: "Ogunleye, Temilade", admission: "GM/012", scores: { math: [15, 15, 41], english: [18, 18, 52], science: [19, 18, 54], social: [18, 19, 53], civic: [19, 18, 55] } },
];

export const COMPONENTS = [
  { name: "CA1", max: 20 },
  { name: "CA2", max: 20 },
  { name: "Exam", max: 60 },
] as const;

export function getTotal(scores: [Mark, Mark, Mark]) {
  if (scores.some((score) => score === null)) return null;
  return scores.reduce<number>((sum, score) => sum + (typeof score === "number" ? score : 0), 0);
}

export function getGrade(total: number | null) {
  if (total === null) return "—";
  if (total >= 70) return "A";
  if (total >= 60) return "B";
  if (total >= 50) return "C";
  if (total >= 45) return "D";
  if (total >= 33) return "E";
  return "F";
}

export function formatMark(mark: Mark) {
  if (mark === null) return "";
  if (mark === "absent") return "Absent";
  return Number.isInteger(mark) ? String(mark) : mark.toFixed(1);
}
