import { advisorPlans } from "./advisor-plans";

export function creationAdvice(
  count: number | undefined,
  minutes: number,
  resources: number,
) {
  if (
    count === undefined ||
    !Number.isInteger(count) ||
    count < 2 ||
    count > 512 ||
    !Number.isFinite(minutes) ||
    minutes < 1 ||
    minutes > 1440 ||
    !Number.isInteger(resources) ||
    resources < 1 ||
    resources > 64
  )
    return [];
  const choices =
    count < 8
      ? ["single", "double", "league"]
      : count <= 16
        ? ["single", "league", "groups-finals"]
        : ["single", "swiss", "groups-finals"];
  return advisorPlans(count, minutes, resources).filter((option) =>
    choices.includes(option.id),
  );
}
