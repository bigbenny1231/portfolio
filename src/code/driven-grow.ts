/**
 * Offline outbox.
 *   - FIFO inside a lane (`task:<id>`, `report:<date>`, `chat:<channelId>`, `photo:<photoId>`, `stock:<itemId>`);
 *     lanes run in parallel, at most 3 at a time.
 *   - A network error keeps the item and retries after 5 s, 15 s, 60 s, then every 5 minutes.
 *   - Every RPC item carries its `p_op_id`, so a retry after an unknown outcome happens once.
 *   - Items belong to the person who queued them; nobody else's session sends them.
 */
export function backoffMs(attempts: number): number {
  if (attempts <= 1) return 5_000;
  if (attempts === 2) return 15_000;
  if (attempts === 3) return 60_000;
  return 300_000;
}
