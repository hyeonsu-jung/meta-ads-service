# Meta Ads Service

사용자가 웹사이트에서 직접 **Meta OAuth(Facebook Login)** 로 로그인하고, 해당 인증 정보로
접근 가능한 광고계정을 실시간 조회하는 서비스 웹 프로젝트입니다.
Next.js 15 (App Router) + TypeScript + Tailwind CSS 4 기반입니다.

## 동작 방식

1. 미로그인 사용자는 `/login`으로 리다이렉트됩니다.
2. "Meta로 로그인" 클릭 → Meta OAuth 동의 화면 (`ads_mcp_management`, `ads_read`, `ads_management`, `business_management` 권한 요청)
3. `/api/auth/callback`에서 인증 코드를 access token으로 교환하고, 장기 토큰(약 60일)으로 연장
4. 토큰은 AES-256-GCM으로 암호화되어 httpOnly 쿠키 세션에 저장됩니다 (서버 DB 없음)
5. 대시보드는 세션 토큰으로 Graph API `/me/adaccounts`를 실시간 조회합니다

## 사전 준비: Meta 앱 설정

1. https://developers.facebook.com/apps 에서 **비즈니스 유형 앱** 생성
2. **Facebook 로그인(Facebook Login for Business)** 제품 추가
3. Facebook 로그인 → 설정 → **유효한 OAuth 리디렉션 URI**에 등록:
   - 개발: `http://localhost:3000/api/auth/callback`
   - 운영: `https://<서비스도메인>/api/auth/callback`
4. 앱 대시보드에서 **앱 ID / 앱 시크릿 코드** 확인
5. 사용 사례에 **Create & manage ads with ads MCP server**를 추가하고 다음 권한을 설정합니다.
   - Ads MCP 필수 권한: `ads_mcp_management` 및 `ads_read` 또는 `ads_management`
   - 앱에서 요청하는 전체 권한: `ads_mcp_management`, `ads_read`, `ads_management`, `business_management`
   - 개발 모드에서는 앱의 관리자/개발자/테스터 역할 사용자만 로그인 가능
   - 전사 사용자 대상 오픈 시 앱 검수(Advanced Access) 필요

## 시작하기

```bash
npm install
cp .env.example .env.local   # META_APP_ID, META_APP_SECRET, SESSION_SECRET 입력
npm run dev
```

http://localhost:3000 접속 → Meta 로그인 → 광고계정 대시보드

## AI 어시스턴트 (Ads MCP 연동)

`/assistant` 페이지는 **Meta 공식 Ads MCP 서버**(`https://mcp.facebook.com/ads`)와 연동된
광고 운영 채팅 어시스턴트입니다.

- 백엔드가 Claude API(Anthropic)의 **MCP 커넥터**로 요청을 보내면, Claude가 MCP 도구
  (계정/캠페인 조회, 성과 리포팅, 인사이트, 활동 로그, 광고 관리 등)를 서버사이드로 호출합니다.
- MCP 서버 인증에는 **로그인한 사용자의 Meta OAuth 토큰**이 그대로 사용되므로,
  사용자는 본인이 권한을 가진 계정만 조회·관리할 수 있습니다.
- 캠페인 생성·수정 등 상태 변경 작업은 어시스턴트가 실행 전 반드시 사용자 확인을 받도록
  시스템 프롬프트에 정의되어 있습니다.
- 필요 환경변수: `ANTHROPIC_API_KEY` (MCP 커넥터는 Anthropic 공식 API에서만 지원 — OpenRouter 등 프록시 불가)

## 구조

```
src/lib/oauth.ts                    # OAuth 상수/설정 (scope, redirect_uri 등)
src/lib/session.ts                  # 암호화 쿠키 세션 (AES-256-GCM)
src/lib/meta.ts                     # Graph API 클라이언트 (/me/adaccounts 페이지네이션)
src/lib/assistant.ts                # Claude API + Ads MCP 커넥터 (pause_turn 재개 포함)
src/app/login/page.tsx              # 로그인 페이지
src/app/api/auth/login/route.ts     # OAuth 시작 (Meta 동의 화면으로 리다이렉트)
src/app/api/auth/callback/route.ts  # code→token 교환, 세션 발급
src/app/api/auth/logout/route.ts    # 세션 삭제
src/app/page.tsx                    # 대시보드 (로그인 필수)
src/app/assistant/page.tsx          # AI 어시스턴트 채팅 (로그인 필수)
src/app/api/assistant/route.ts      # POST /api/assistant — 어시스턴트 응답 생성
src/app/api/accounts/route.ts       # GET /api/accounts — 계정 목록 JSON API (로그인 필수)
src/components/AccountsTable.tsx    # 검색/상태/비즈니스 필터 테이블
src/components/AssistantChat.tsx    # 채팅 UI
```

## 환경변수 (.env.local)

| 변수 | 설명 |
|---|---|
| `META_APP_ID` | Meta 앱 ID |
| `META_APP_SECRET` | Meta 앱 시크릿 (절대 커밋 금지) |
| `META_API_VERSION` | Graph API 버전 (기본 v23.0) |
| `APP_URL` | 서비스 기본 URL — OAuth 콜백 주소의 기준 |
| `SESSION_SECRET` | 세션 쿠키 암호화 키 (긴 랜덤 문자열) |
| `ANTHROPIC_API_KEY` | Claude API 키 — AI 어시스턴트 기능에 필요 |

## 주의

- `.env.local`은 `.gitignore`에 포함되어 있습니다. 앱 시크릿과 세션 키를 절대 커밋하지 마세요.
- 토큰이 만료되면 자동으로 `/login?error=expired`로 이동합니다.
