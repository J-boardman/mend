import { useMemo } from "react";
import type { FunctionArgs, FunctionReference } from "convex/server";
import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { isDone } from "../../convex/lib/rules";

// Outside render: the lint can't tell these run in optimistic updates, not render.
const now = () => Date.now();
const tempId = () => crypto.randomUUID();

// Every write the Today screen makes, each with an optimistic update so the
// screen changes on tap. Memoised: withOptimisticUpdate returns a new function
// on every render.
export function useHabitActions(): Actions {
  const logM = useConvexMutation(api.checkIns.log);
  const clearM = useConvexMutation(api.checkIns.clear);
  const createM = useConvexMutation(api.habits.create);
  const updateM = useConvexMutation(api.habits.update);
  const stopM = useConvexMutation(api.habits.stop);

  return useMemo(
    () => ({
      log: logM.withOptimisticUpdate((store, args) => {
        const month = args.date.slice(0, 7);
        const list = store.getQuery(api.checkIns.month, { month });
        const habit = store.getQuery(api.habits.list, {})?.find((h) => h._id === args.habitId);
        if (!list || !habit) return;
        const old = list.find((c) => c.habitId === args.habitId && c.date === args.date);
        const entry = {
          at: old?.at ?? now(),
          habitId: args.habitId,
          date: args.date,
          value: args.value,
          parts: args.parts,
          skipped: args.skipped,
          done: isDone(habit, args),
        };
        store.setQuery(api.checkIns.month, { month }, [...list.filter((c) => c !== old), entry]);
      }),

      clear: clearM.withOptimisticUpdate((store, args) => {
        const month = args.date.slice(0, 7);
        const list = store.getQuery(api.checkIns.month, { month });
        if (!list) return;
        store.setQuery(
          api.checkIns.month,
          { month },
          list.filter((c) => !(c.habitId === args.habitId && c.date === args.date)),
        );
      }),

      create: createM.withOptimisticUpdate((store, args) => {
        const list = store.getQuery(api.habits.list, {});
        if (!list) return;
        const order = list.reduce((m, h) => Math.max(m, h.order), 0) + 1;
        store.setQuery(api.habits.list, {}, [
          ...list,
          {
            ...args,
            _id: tempId() as Id<"habits">,
            _creationTime: now(),
            userId: (list[0]?.userId ?? "") as Id<"users">,
            name: args.name.trim(),
            order,
          },
        ]);
      }),

      update: updateM.withOptimisticUpdate((store, { id, ...f }) => {
        const list = store.getQuery(api.habits.list, {});
        if (!list) return;
        store.setQuery(
          api.habits.list,
          {},
          list.map((h) => (h._id === id ? { ...h, ...f, name: f.name.trim() } : h)),
        );
      }),

      stop: stopM.withOptimisticUpdate((store, { id, date }) => {
        const list = store.getQuery(api.habits.list, {});
        if (!list) return;
        store.setQuery(
          api.habits.list,
          {},
          list.map((h) => (h._id === id ? { ...h, endDate: date } : h)),
        );
      }),
    }),
    [logM, clearM, createM, updateM, stopM],
  );
}

// What the screen needs from its writes. The Convex mutations above fit it.
type Args<F extends FunctionReference<"mutation">> = FunctionArgs<F>;
export type Actions = {
  log: (a: Args<typeof api.checkIns.log>) => Promise<unknown>;
  clear: (a: Args<typeof api.checkIns.clear>) => Promise<unknown>;
  create: (a: Args<typeof api.habits.create>) => Promise<unknown>;
  update: (a: Args<typeof api.habits.update>) => Promise<unknown>;
  stop: (a: Args<typeof api.habits.stop>) => Promise<unknown>;
};
