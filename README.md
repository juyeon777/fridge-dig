# 🧊 냉장고 파먹기

식재료의 소비기한을 보관 방식에 맞게 계산하고, 임박·만료 상태를 한눈에 보여주어 버려지는 음식을 줄이는 웹서비스입니다.

> 2026학년도 2학기 초급프로젝트 Term Project (개인)

**배포 주소: http://s.jedutools.io:21253** (JCloud)

## 해결하려는 문제

냉장고에 넣어 둔 식재료를 잊어버려 기한을 넘기고 버리는 일이 잦습니다. 이 서비스는 넣을 때 소비기한을 자동으로 제안하고, 급한 순서로 보여주며, 이번 달에 얼마나 버렸는지 알려줍니다.

## 핵심 기능

| 기능 | 설명 |
|---|---|
| 로그인 | 이메일·비밀번호 회원가입·로그인, Google 로그인, 로그아웃. 로그인해야 냉장고가 보입니다. |
| 식재료 등록·수정·삭제 | 이름, 가격, 분류, 보관 방식, 구매일, 소비기한 |
| 소비기한 제안 | 분류와 보관 방식(냉장·냉동·실온)에 따라 자동 계산 |
| 냉장고 화면 | 냉동실·냉장실·실온 칸에 나눠 담고, 칸마다 가로로 넘겨 보기. 이름에 맞는 3D 아이콘 자동 선택(예: 감자 🥔, 대패삼겹살 🥩) |
| 신선도 표시 | 신선(초록), 임박 3일 이하(노랑·아이콘 흔들림), 만료(빨강·시든 아이콘과 파리). 탭 제목에 급한 식재료 개수 표시 |
| 소비·폐기 처리 | "먹었어요"·"버렸어요"와 되돌리기 |
| 이번 달 리포트 | 소비율, 버린 금액, **기한 임박 식재료** 목록. 식재료를 누르면 냉장고의 해당 카드로 이동해 강조 |
| 폰 화면 | 아래 탭바(냉장고·넣기·리포트)로 전환, 칸은 접어 두고 개수·임박 배지만 표시, 눌러서 펼치기 |
| 홈 화면 추가 | 아이폰·안드로이드 홈 화면에 앱 아이콘으로 추가하면 주소창 없이 앱처럼 열림 |

## 서비스 규칙

| 규칙 | 화면 | Security Rules |
|---|---|---|
| 만료된 식재료는 소비할 수 없고 폐기만 가능 | ✅ | ✅ |
| 만료된 식재료의 소비기한은 바꿀 수 없음 (규칙 우회 방지) | ✅ | ✅ |
| 소비·폐기한 식재료는 수정·삭제할 수 없고 되돌리기만 가능 | ✅ | ✅ |
| 이름 1~30자, 가격 0~100만 원 정수, 구매일은 미래 불가, 소비기한은 구매일 이후 | ✅ | 일부 (이름·가격) |

처리한 식재료는 리포트 집계에 쓰이므로 삭제하지 않고 보관합니다. 잘못 등록한 보관 중 식재료만 삭제할 수 있습니다.

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 프런트엔드 | React 19, TypeScript, Vite, Tailwind CSS |
| 아이콘 | [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D (MIT, [`public/food/LICENSE`](public/food/LICENSE)) |
| 인증 · 데이터 | Firebase Authentication, Cloud Firestore |
| 테스트 · CI | Vitest, Firebase 에뮬레이터, GitHub Actions |
| 배포 | JCloud (Ubuntu 24.04, nginx) |

## 코드 구조와 디자인 패턴

화면, 처리 규칙, 데이터 접근을 나누고 디자인 패턴 9종을 적용했습니다.

```
src/
├─ pages/, components/   화면: 입력과 결과 표시만 담당
├─ application/          사용 흐름: Facade, Observer, Command
├─ domain/               처리 규칙: Strategy, State, Factory Method, Chain of Responsibility
└─ data/                 데이터 접근: Repository, Adapter (Firebase는 여기서만 사용)
```

| 패턴 | 적용 기능 | 위치 |
|---|---|---|
| Strategy | 보관 방식별 소비기한 계산 | `src/domain/expiry.ts` |
| State | 신선·임박·만료·소비·폐기 상태별 허용 행동 | `src/domain/foodState.ts` |
| Factory Method | 분류별 기본값으로 식재료 생성, 입력 검사 | `src/domain/foodFactory.ts` |
| Adapter | Firestore 문서 ↔ 앱의 Item 변환 | `src/data/FirestoreItemAdapter.ts` |
| Repository | 식재료 저장·조회 인터페이스 | `src/data/ItemRepository.ts`, `FirestoreItemRepository.ts` |
| Observer | 변경 시 목록·리포트·탭 제목 갱신 | `src/application/Subject.ts`, `tabTitleObserver.ts` |
| Command | 먹었어요·버렸어요·삭제와 되돌리기 | `src/application/commands.ts` |
| Facade | 화면이 쓰는 단일 창구 | `src/application/PantryFacade.ts` |
| Chain of Responsibility | 이름으로 아이콘 찾기: 한 글자 정확히 일치 → 낱말 포함(긴 낱말 우선) → 분류 기본 아이콘 | `src/domain/foodIcon.ts` |

패턴 적용 전 구조는 [PR #5](https://github.com/juyeon777/fridge-dig/pull/5)의 `PantryPage.tsx` 하나에 모든 코드가 있던 형태이며, 패턴별 변경은 PR #11, #12, #8, #9, #10, #17(Chain of Responsibility)에서 확인할 수 있습니다.

## 데이터 구조와 접근 권한

```
users/{uid}/items/{itemId}
  name         string     식재료 이름 (1~30자)
  category     string     meat | seafood | vegetable | fruit | dairy | etc
  storage      string     fridge | freezer | room
  price        int        가격 (0~1,000,000원)
  purchasedOn  string     구매일 'YYYY-MM-DD'
  expiresAt    timestamp  소비기한 당일 23:59:59.999 (한국 시간)
  status       string     active | consumed | discarded
  resolvedAt   timestamp  소비·폐기한 시각 (보관 중이면 null)
  createdAt    timestamp  등록 시각 (서버 시각)
```

| 사용자 | 읽기 | 등록 | 수정 | 삭제 |
|---|---|---|---|---|
| 비로그인 | ❌ | ❌ | ❌ | ❌ |
| 본인 (`uid` 일치) | ✅ | ✅ 값 검사 통과 시 | ✅ 서비스 규칙 통과 시 | ✅ 보관 중일 때만 |
| 다른 사용자 | ❌ | ❌ | ❌ | ❌ |

규칙 전문은 [`firestore.rules`](firestore.rules)에 있습니다.

## 로컬 실행

Node.js 24 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # Firebase 웹 앱 설정값 입력
npm run dev                  # http://localhost:5173
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 타입 검사 후 프로덕션 빌드 (`dist/`) |
| `npm test` | 처리 규칙 단위 테스트 49개 (Firebase 불필요) |
| `npm run test:rules` | Security Rules 테스트 12개 (Firestore 에뮬레이터, **Java 21 이상** 필요) |
| `npm run lint` | 코드 검사 |

실제 Firebase 대신 에뮬레이터로 화면을 확인하려면 에뮬레이터를 켠 상태에서 `VITE_USE_EMULATOR=true npm run dev`로 실행합니다.

```bash
npx firebase emulators:start --only auth,firestore --project fridge-dig
```

## Firebase 설정 (재현 방법)

1. Firebase 프로젝트를 만들고 **웹 앱**을 등록해 설정값을 `.env.local`에 입력합니다.
2. **Authentication → 로그인 방법**에서 이메일/비밀번호와 Google을 사용 설정합니다.
3. **Authentication → 설정 → 승인된 도메인**에 배포 도메인(`s.jedutools.io`)을 추가합니다.
4. **Firestore Database**를 만들고(위치 `asia-northeast3`, 프로덕션 모드) **규칙** 탭에 [`firestore.rules`](firestore.rules)를 게시합니다.

## 배포 (JCloud)

```bash
JCLOUD_KEY=~/.ssh/<키 파일>.pem JCLOUD_PORT=<SSH 포트> ./deploy/deploy.sh
```

빌드 → 업로드 → nginx 설정 → 교체 → 서버 내부 확인을 한 번에 실행합니다. 설정은 [`deploy/nginx.conf`](deploy/nginx.conf)에 있습니다. 키 파일은 저장소에 넣지 않습니다.

## 채점용 확인 순서

테스트 계정(A, B)의 아이디와 비밀번호는 **LMS 제출란**에 기재했습니다. 계정 A에는 시연 데이터가 들어 있습니다.

> 신선·임박·만료 상태는 확인하는 날짜 기준으로 계산됩니다. 2026-12-12에 넣은 시연 데이터라 우유·삼겹살·사과는 12월 중순 이후 만료로 보이며, 이번 달 리포트는 매월 1일에 새로 집계됩니다.

1. 배포 주소에 접속해 계정 A로 로그인합니다.
2. 냉장실의 빨간색 "시금치"(만료, 파리 아이콘)의 **먹었어요**가 비활성인 것을 확인합니다.
3. 리포트의 **기한 임박 식재료**에서 식재료를 누르면 냉장고의 해당 카드로 이동해 강조됩니다.
4. 냉동실 "대패삼겹살"(기한 2027-03-10)의 **먹었어요** → 화면 아래 **되돌리기**를 눌러 봅니다.
5. 새 식재료를 넣고(이름에 맞는 아이콘이 미리 보임) 새로고침해 유지되는지 확인합니다.
6. 로그아웃 후 계정 B로 로그인하면 A의 식재료가 보이지 않습니다.
7. 폰(또는 브라우저 폭 1024px 미만)에서는 아래 탭바로 냉장고·넣기·리포트를 오가고, 칸을 눌러 펼칩니다.

## 검증 결과

자동 테스트, 화면 확인, 배포 환경 권한 확인 결과는 [`docs/verification.md`](docs/verification.md)에 정리했습니다.

## 개발 방식과 AI 활용

기능 단위로 Issue → Branch → Pull Request → Merge 순서로 진행했고, 각 PR에 변경 이유·확인 결과·AI와 외부 자료 활용 내역을 기록했습니다. 코드와 테스트 작성에 AI(Claude Code)를 활용했으며, 주제·범위·패턴 선택과 머지는 직접 검토하고 결정했습니다.
