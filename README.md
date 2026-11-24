# 🧊 냉장고 파먹기

식재료의 유통기한을 보관 방식에 맞게 계산하고, 임박·만료 상태를 한눈에 보여주어 버려지는 음식을 줄이는 웹서비스입니다.

> 2026학년도 2학기 초급프로젝트 Term Project (개인)

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 프런트엔드 | React 19, TypeScript, Vite, Tailwind CSS |
| 인증 · 데이터 | Firebase Authentication, Cloud Firestore |
| 테스트 · CI | Vitest, GitHub Actions |
| 배포 | JCloud |

## 핵심 기능 (예정)

- 로그인 / 로그아웃
- 식재료 등록 · 조회 · 수정 · 보관 처리
- 보관 방식(냉장·냉동·실온)별 유통기한 자동 계산
- 신선 → 임박 → 만료 상태 표시, 만료 식재료 소비 제한
- 소비 · 폐기 처리와 월간 리포트

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # Firebase 설정값 입력
npm run dev
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 타입 검사 후 프로덕션 빌드 (`dist/`) |
| `npm test` | 단위 테스트 실행 |
| `npm run lint` | 코드 검사 |

## 환경 변수

`.env.example`을 참고해 `.env.local`에 Firebase 웹 앱 설정값을 입력합니다. `.env.local`은 저장소에 올라가지 않습니다.

## 개발 방식

기능 단위로 Issue → Branch → Pull Request → Merge 순서로 진행하며, 각 PR에 변경 이유·확인 결과·외부 자료 활용 내역을 기록합니다.
