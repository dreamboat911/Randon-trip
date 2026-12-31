/** 0 이상 1 미만의 난수를 돌려주는 함수. 테스트에서는 고정된 값을 넣는다. */
export type Rng = () => number;

export function pickOne<T>(items: readonly T[], rng: Rng): T | undefined {
  return items[Math.floor(rng() * items.length)];
}
