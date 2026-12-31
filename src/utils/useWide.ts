import { useWindowDimensions } from 'react-native';

/** 펼친 폴드나 태블릿처럼 두 칸으로 나눌 만큼 넓은 화면인지 */
export function useWide(): boolean {
  return useWindowDimensions().width >= 700;
}
