import type { MutationCtx, QueryCtx } from "../_generated/server";

// The signed-in person's user record, or null when signed out or not yet created.
export async function currentUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

// For writes: the user's id, creating the record if this is their first write.
export async function userIdForWrite(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Sign in to do that");
  const existing = await currentUser(ctx);
  if (existing) return existing._id;
  return await ctx.db.insert("users", {
    tokenIdentifier: identity.tokenIdentifier,
    name: identity.givenName ?? identity.name,
  });
}
