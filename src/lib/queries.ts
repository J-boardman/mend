import { convexQuery } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";

// Queries shared by route loaders and screens, so a preload warms what the screen reads.
export const habitsQuery = convexQuery(api.habits.list, {});
export const monthQuery = (month: string) => convexQuery(api.checkIns.month, { month });
