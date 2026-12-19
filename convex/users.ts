import { mutation, query } from "./_generated/server";
import { currentUser } from "./lib/auth";

// The signed-in person, or null before `ensure` has run.
export const current = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    return user && { _id: user._id, name: user.name };
  },
});

// Creates the user record on first sign-in. Safe to call on every load.
export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    const existing = await currentUser(ctx);
    if (existing) return existing._id;
    return await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      name: identity.givenName ?? identity.name,
    });
  },
});
