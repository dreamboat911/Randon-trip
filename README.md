# 랜덤 여행 (Random Trip)

계획형(J)도 즉흥형(P)처럼 떠날 수 있게, 여행 날짜만 정하면 **관광지·맛집·행사를 앱이 랜덤으로 골라 일정을 짜 주는** 모바일 앱입니다.

- 플랫폼: iOS / Android (Expo + React Native + TypeScript)
- 대상: 국내 여행 (해외 확장을 고려한 구조)
- 로그인 없음, 일정은 기기에 저장

## 실행하기

```bash
npm install
npx expo start
```

휴대폰에 **Expo Go** 앱을 설치하고 터미널에 뜨는 QR 코드를 찍으면 바로 실행됩니다.

### 링크로 열어 보는 체험판

```bash
npm run demo:web                           # dist/web-demo.html 파일 하나
npm run demo:web -- https://주소/하위경로   # 웹 호스팅에 올릴 폴더 dist/pages
```

인증키를 빼고 앱에 담긴 데이터로 만듭니다. `gh-pages` 브랜치에 올린 파일이 이 저장소의 웹 주소로 열립니다.

## 주요 기능

- 날짜·기간(당일치기~3박 4일)을 고르면 하루를 오전·점심·오후·저녁으로 나눠 랜덤으로 채웁니다.
- 지역은 17개 시·도 중에서 고르거나 랜덤으로 뽑습니다.
- 필터: 이동 수단, 이동 반경, 못 먹는 음식
- 여행 날짜에 열리는 축제가 있으면 오후 일정에 들어갈 수 있습니다.
- 마음에 안 드는 칸은 여행마다 5번까지 다시 뽑을 수 있습니다.
- 동선 약도, 카카오맵 연결, 일정 공유

## 데이터

인증키가 없으면 앱에 담긴 유명 명소·시장 데이터(`src/data/sample/places.ts`)로 동작합니다.
이 데이터는 사진이 없고 좌표가 근삿값이며, 축제는 열리는 달만 담고 있습니다.

한국관광공사 TourAPI를 쓰면 사진, 주소, 설명, 실제 축제 날짜가 나옵니다.

1. [공공데이터포털](https://www.data.go.kr/data/15101578/openapi.do)에서 "한국관광공사_국문 관광정보 서비스"를 활용 신청합니다.
2. `.env.example`을 `.env.local`로 복사하고 인증키를 넣습니다.
3. `npx expo start --clear`로 다시 실행합니다.

`.env.local`은 저장소에 올라가지 않습니다. 다만 `EXPO_PUBLIC_` 값은 빌드한 앱 안에 들어가므로,
스토어에 공개하기 전에는 인증키를 가진 중계 서버를 두는 편이 안전합니다.

## 폴더 구조

```
src/
  app/            화면 (Expo Router: 파일 하나 = 화면 하나)
  components/     공통 UI
  domain/         타입과 랜덤 일정 생성 로직
  data/           지역 목록, 내장 장소, 데이터 출처(TourAPI·내장)
  services/       일정 생성·저장 흐름
  storage/        기기 저장소
  i18n/           화면 문구 (현재 한국어)
  theme/          색상
```

해외로 넓힐 때는 `PlaceSource`를 구현한 새 데이터 출처와 지역 목록을 추가합니다.
언어를 늘릴 때는 `src/i18n/locales/`에 파일을 만들어 `src/i18n/index.ts`에 등록합니다.

## 검사

```bash
npm test
npm run typecheck
npm run lint
```

## 앱 빌드

```bash
npx eas-cli@latest build --profile preview --platform android   # 설치용 APK
npx eas-cli@latest build --profile production                   # 스토어 제출용
```

Expo 계정이 필요합니다. iOS 빌드에는 Apple Developer 계정도 필요합니다.
