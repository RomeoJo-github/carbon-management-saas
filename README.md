# 탄소 관리 플랫폼 — CT-045 PCF 대시보드

**제품:** CT-045 컴퓨터 화면 · **기술 스택:** Next.js 16 (App Router) + TypeScript + Prisma 5 + **PostgreSQL** + Recharts + Tailwind CSS

---

## 로컬 실행 방법 (5단계)

> **사전 요구사항:** PostgreSQL 서버가 실행 중이어야 합니다.  
> 설치: `winget install -e --id PostgreSQL.PostgreSQL.17`

```bash
# 1. 저장소 클론 후 의존성 설치
npm install

# 2. .env 파일 생성 (PostgreSQL 접속 정보 설정)
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/carbon_dashboard"
# psql로 DB 생성: CREATE DATABASE carbon_dashboard;

# 3. DB 마이그레이션 실행
npx prisma migrate dev

# 4. 시드 데이터 삽입 (과제 제공 데이터 포함)
npx ts-node prisma/seed.ts

# 5. 개발 서버 시작
npm run dev
```

브라우저에서 http://localhost:3000 접속

---

## 시스템 설계

### 아키텍처 개요

```
┌─────────────────────────────────────────────────────────┐
│                   Next.js App Router                    │
│                                                         │
│  Pages (Server Components)   API Routes (Route Handlers)│
│  ├── / (대시보드)             ├── /api/activities        │
│  ├── /activities              ├── /api/emission-factors  │
│  ├── /emission-factors        ├── /api/pcf               │
│  ├── /report                  └── /api/import            │
│  └── /import                                             │
│                                                         │
│  Client Components (차트, 폼, 인터랙션)                 │
└─────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│              lib/ (비즈니스 로직)                        │
│  ├── prisma.ts   (DB 클라이언트 싱글톤)                  │
│  └── pcf.ts      (PCF 계산 엔진, GHG Scope 분류)        │
└─────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│         Prisma ORM + PostgreSQL (carbon_dashboard)       │
│  ├── ActivityData    (활동 데이터)                       │
│  └── EmissionFactor  (배출계수, 버전 이력)               │
└─────────────────────────────────────────────────────────┘
```

### DB 스키마 (ERD)

```
ActivityData
├── id           Int        PK
├── date         DateTime   활동 발생 일자
├── activityType String     전기 | 원소재 | 운송
├── description  String     예: 한국전력, 플라스틱 1
├── quantity     Float      활동량
├── unit         String     kWh | kg | ton-km
├── ghgScope     String     Scope2 | Scope3_upstream | Scope3_downstream
├── productId    String     제품 식별자 (CT-045)
├── createdAt    DateTime
└── updatedAt    DateTime

EmissionFactor
├── id            Int        PK
├── item          String     배출계수 항목 키 (유니크 식별자)
├── activityType  String     전기 | 원소재 | 운송
├── description   String     표시명
├── factor        Float      kgCO₂e 계수 값
├── unit          String     단위 (kgCO₂e / kWh 등)
├── version       Int        버전 번호 (자동 증가)
├── source        String     출처 (KEITI, IPCC 등)
├── isActive      Boolean    현재 활성 여부
├── effectiveFrom DateTime   적용 시작일
├── effectiveTo   DateTime?  적용 종료일 (버전 만료 시 설정)
└── createdAt     DateTime
```

### GHG Scope 분류 (GHG Protocol 기반)

| 활동 유형 | GHG Scope | 설명 |
|---|---|---|
| 전기 (한국전력) | **Scope 2** | 간접 에너지 배출 - 구입 전기 사용 |
| 원소재 (플라스틱 1, 2) | **Scope 3 Upstream** | 공급망 원자재 생산 단계 |
| 운송 (트럭) | **Scope 3 Downstream** | 제품 유통/운송 단계 |

### PCF 계산식

```
배출량(kgCO₂e) = 활동량 × 배출계수

예시:
- 전기 110 kWh × 0.456 kgCO₂e/kWh = 50.16 kgCO₂e (Scope 2)
- 플라스틱1 230 kg × 2.3 kgCO₂e/kg = 529 kgCO₂e (Scope 3 Upstream)
- 트럭 41 ton-km × 3.5 kgCO₂e/ton-km = 143.5 kgCO₂e (Scope 3 Downstream)
```

---

## 주요 기능

| 기능 | 설명 |
|---|---|
| **PCF 대시보드** | Scope별 파이차트, 월별 추이 막대그래프, 누적 스택 차트, KPI 카드 |
| **활동 데이터 관리** | CRUD, 유효성 검증, GHG Scope 자동 분류 |
| **배출계수 관리** | 버전 이력 관리 (새 버전 추가 시 기존 자동 비활성화) |
| **PCF 전과정 보고서** | 항목별/Scope별 상세 배출량 테이블, 진행 바 시각화 |
| **Excel 임포트** | 과제 제공 Excel 파일 그대로 업로드 → 자동 파싱 저장 (보너스) |

---

## 설계 결정 이유 및 Trade-off

### 1. PostgreSQL 채택
**결정:** PostgreSQL 사용 (과제 스펙 Optional 항목 구현)  
**이유:** 실제 SaaS 환경을 고려한 프로덕션 수준 DB 선택. 동시 쓰기, 트랜잭션, 인덱스 성능 모두 SQLite 대비 우수  
**Trade-off:** 로컬 실행 시 PostgreSQL 서버 사전 설치 필요 → `winget install PostgreSQL` 한 줄로 해결 가능. Prisma 덕분에 SQLite로 전환도 `DATABASE_URL` 한 줄 변경으로 가능

### 2. Server Components + Route Handlers 구조
**결정:** 데이터 읽기는 Server Components에서 직접 DB 접근, 수정/삭제는 API Routes 사용  
**이유:** 대시보드/보고서 같은 읽기 전용 페이지는 서버 렌더링으로 초기 로딩 최적화  
**Trade-off:** 데이터 변경 후 `router.refresh()`로 리프레시 필요 → SWR/React Query 도입 시 개선 가능

### 3. 배출계수 버전 이력 관리
**결정:** 새 버전 추가 시 기존 레코드를 삭제하지 않고 `isActive=false` + `effectiveTo` 설정  
**이유:** 탄소 회계에서 배출계수는 연도별로 개정됨 (예: 한국전력 배출계수 매년 갱신). 과거 데이터 소급 계산 가능해야 함  
**Trade-off:** 버전별 재계산 기능은 현재 미구현 (활성 계수만 적용)

### 4. Zod 스키마 기반 API 검증
**결정:** 모든 API Route에 Zod 입력 검증 + react-hook-form 클라이언트 검증 이중 적용  
**이유:** 클라이언트 검증은 UX 개선, 서버 검증은 보안/신뢰성 보장  
**Trade-off:** 스키마 중복 정의 → tRPC 도입 시 타입 공유로 개선 가능

---

## AI 사용 내역

| 단계 | 사용 도구 | Prompt 요약 | 결정 |
|---|---|---|---|
| 과제 분석 | Cursor Agent | Excel 파일 파싱 및 과제 요구사항 추출 | - |
| 아키텍처 설계 | Cursor Agent | "Next.js App Router + Prisma + PostgreSQL로 PCF 대시보드 기획" | Server Components 구조, Prisma 모델 설계 결정 |
| Prisma 7 이슈 | Cursor Agent | Prisma 7 driver adapter 에러 해결 | Prisma 5로 다운그레이드 (안정성 우선) |
| 컴포넌트 구현 | Cursor Agent | "Recharts 파이차트, 누적 막대그래프 구현" | `ScopePieChart`, `ActivityStackedBar` 컴포넌트 분리 |
| PCF 계산 로직 | Cursor Agent | "GHG Protocol 기반 배출량 계산 함수 작성" | `calculatePCF` 순수 함수로 분리 (테스트 용이) |
| Excel 임포트 | Cursor Agent | "xlsx 라이브러리로 과제 Excel 파싱" | 헤더 3행 자동 스킵, 배출계수 컬럼 무시 |
| UI/UX 개선 | Cursor Agent | "비전문가도 이해하기 쉬운 KPI 카드, GHG Scope 설명 배너" | AlertCircle 배너로 도메인 개념 안내 |

**AI 활용 시 직접 판단한 부분:**
- Prisma 7의 breaking change를 확인하고 v5 다운그레이드 결정
- GHG Scope 2/3 분류 기준 (GHG Protocol Corporate Standard 참고)
- 배출계수 버전 이력 관리 방식 (`isActive + effectiveTo` 패턴)
- PostgreSQL 선택 (과제 Optional 스펙 구현, 프로덕션 수준 DB)

---

## 작업 소요 시간

| 단계 | 소요 시간 |
|---|---|
| 과제 분석 및 기획 | ~30분 |
| 프로젝트 셋업 (Prisma 7→5 이슈 포함) | ~45분 |
| DB 스키마 + 시드 데이터 | ~20분 |
| API Routes 구현 | ~30분 |
| UI 컴포넌트 + 페이지 구현 | ~90분 |
| Excel 임포트 기능 | ~20분 |
| README 작성 | ~15분 |
| **총** | **~4시간** |

시간이 많이 소요된 부분: Prisma 7의 새로운 driver adapter API 방식 파악 및 안정적인 v5 다운그레이드 결정
