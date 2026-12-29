export type CategoryScore = {
  name: string;
  weight: number;
  scores: Array<number | null>;
  maxScore: number;
};

export function validateWeights(weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return Math.abs(total - 100) < 0.001;
}

export function averageCategory(scores: Array<number | null>, maxScore: number) {
  const present = scores.filter((score): score is number => score !== null);
  if (present.length === 0 || maxScore <= 0) {
    return null;
  }

  const total = present.reduce((sum, score) => sum + score, 0);
  return (total / present.length / maxScore) * 100;
}

export function computeFinalGrade(
  categories: CategoryScore[],
  rounding = 0,
): number | null {
  if (!validateWeights(categories.map((category) => category.weight))) {
    throw new Error("Category weights must total 100%.");
  }

  let weighted = 0;
  for (const category of categories) {
    const average = averageCategory(category.scores, category.maxScore);
    if (average === null) {
      return null;
    }
    weighted += average * (category.weight / 100);
  }

  const factor = 10 ** rounding;
  return Math.round(weighted * factor) / factor;
}

export function attendancePercentage(presentLike: number, total: number) {
  if (total === 0) {
    return 0;
  }
  return Math.round((presentLike / total) * 1000) / 10;
}
