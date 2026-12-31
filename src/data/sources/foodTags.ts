import type { FoodRestriction } from '@/domain/types';

/**
 * TourAPI 목록에는 메뉴 정보가 없어서 상호로 음식 종류를 추정한다.
 * 상호에 드러나지 않는 메뉴는 걸러 내지 못하므로 화면에도 그렇게 안내한다.
 */
const KEYWORDS: Record<FoodRestriction, RegExp> = {
  seafood:
    /횟집|회관?센터|활어|물회|해물|해산물|수산|생선|조개|꼬막|장어|대게|꽃게|게장|굴밥|굴국|굴구이|낙지|쭈꾸미|주꾸미|오징어|문어|아구|아귀|복어|복국|전복|새우|대하|재첩|멸치|매운탕|추어|스시|초밥|참치|고등어|갈치|과메기|홍어|어시장/,
  meat: /갈비|삼겹|불고기|한우|정육|고기|돼지|돈까스|돈가스|족발|보쌈|곱창|막창|순대|곰탕|설렁탕|육회|닭|치킨|통닭|오리|스테이크|숯불|국밥|감자탕|버거/,
  spicy: /매운|떡볶이|짬뽕|마라|불닭|닭갈비|아구찜|아귀찜|낙지볶음|쭈꾸미|주꾸미|육개장|부대찌개|매운탕|감자탕|닭발/,
};

export function guessFoodTags(name: string): FoodRestriction[] {
  return (Object.keys(KEYWORDS) as FoodRestriction[]).filter((tag) => KEYWORDS[tag].test(name));
}
