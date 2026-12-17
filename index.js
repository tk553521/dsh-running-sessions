import { z } from 'zod';
import { LIFECYCLE_KEY, initialLifecycle, foldLifecycle } from './lifecycle.js';
export const inject = ['sessionProjections'];
export async function apply(ctx) {
  const schema = z.object({
    status:z.enum(['none','running','completed','error','aborted','blocked','max-tokens','interrupted','forked','unknown']),
    lastAt:z.number(), startedAt:z.number(), endedAt:z.number().nullable(),
    detail:z.string(), turn:z.number(), ownFrom:z.number(),
  });
  await ctx.sessionProjections.register({
    key:LIFECYCLE_KEY, stateSchema:schema, stateVersion:1,
    init:initialLifecycle, apply:foldLifecycle,
    wire:{viewSchema:schema, view:state=>state, summary:true},
  });
}
