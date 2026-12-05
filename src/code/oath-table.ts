export async function rollDie(
  hmac: HmacFn,
  seed: Uint8Array,
  seq: number,
  index: number,
  sides: number,
): Promise<number> {
  const limit = 2 ** 32 - (2 ** 32 % sides);
  for (let k = 0; ; k++) {
    const digest = await hmac(seed, encoder.encode(`${seq}:${index}:${k}`));
    const x = uint32BE(digest);
    if (x < limit) return 1 + (x % sides);
  }
}
