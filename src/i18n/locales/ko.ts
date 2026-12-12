export const ko = {
  common: {
    appName: '랜덤 여행',
    back: '뒤로',
    comingSoon: '곧 만들어질 화면이에요.',
  },
  home: {
    title: '랜덤 여행',
    tagline: '계획은 앱이 대신 세울게요. 당신은 떠나기만 하세요.',
    createTrip: '랜덤 여행 만들기',
    savedTrips: '저장된 여행',
    empty: '아직 저장된 여행이 없어요.',
    tripSummary: '{{region}} · {{date}} · {{duration}}',
  },
  duration: {
    dayTrip: '당일치기',
    nightsDays: '{{nights}}박 {{days}}일',
  },
  tripNew: {
    title: '여행 설정',
  },
  tripDetail: {
    title: '여행 일정',
    notFound: '여행을 찾을 수 없어요.',
  },
  placeDetail: {
    title: '장소 정보',
  },
} as const;

export type Translation = typeof ko;
