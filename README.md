# PET MARKET — 배포용 스타터

다크 테마 상품 카탈로그 + 회원가입/로그인 + 관리자 상품 관리 + 요청 내역 + 1:1 문의 템플릿입니다.

## 중요한 운영 범위
이 템플릿은 상품 정보 표시와 문의/요청 접수 및 수동 상태 관리용입니다. 실제 상품권 PIN 수집·검증, 결제 처리, Roblox 아이템 거래/전달 자동화는 포함하지 않습니다. PIN, 비밀번호, 인증코드 등 비밀정보를 고객에게 입력받지 마세요. Adopt Me / Roblox의 이용약관과 상업적 이용 규칙을 확인한 뒤 적법하게 사용할 수 있는 상품과 이미지로 운영하세요.

## 1. Supabase 프로젝트 만들기
1. https://supabase.com 에서 프로젝트를 생성합니다.
2. 왼쪽 SQL Editor → New query에서 `supabase-schema.sql` 전체를 실행합니다.
3. Project Settings → API에서 Project URL과 `anon` public key를 복사합니다.
4. `app.js` 상단의 `SUPABASE_URL`, `SUPABASE_ANON_KEY`에 입력합니다.
   - `service_role` 키는 절대 넣으면 안 됩니다.
5. Authentication → URL Configuration에서 배포 사이트 주소를 Site URL 및 Redirect URLs에 등록합니다.
6. 이메일 인증을 켠 경우 가입 확인 메일을 눌러야 로그인할 수 있습니다.

## 2. 관리자 계정 지정
1. 사이트에서 본인 이메일로 회원가입합니다.
2. Supabase → Table Editor → profiles에서 본인 행이 생성됐는지 확인합니다.
3. SQL Editor에서 아래 명령의 이메일을 본인 이메일로 바꿔 실행합니다.

```sql
update public.profiles
set role = 'admin'
where email = 'YOUR_EMAIL@example.com';
```

관리자 권한은 데이터베이스에서만 지정하세요. 브라우저 코드를 수정해 관리자 권한을 얻는 방식은 사용하지 마세요.

## 3. GitHub Pages 배포
1. 압축을 풀고 파일 전체를 GitHub 저장소 루트에 업로드합니다.
2. 저장소 Settings → Pages → Deploy from a branch → `main` / `/ (root)` 선택 후 Save.
3. 잠시 후 표시되는 GitHub Pages 주소로 접속합니다.
4. Supabase Authentication URL 설정에도 해당 주소를 추가합니다.

## 4. 상품 등록
관리자 로그인 → 관리자 버튼 → 상품 등록/수정에서 이름, 카테고리, 가격, 이미지 URL, 설명을 입력하고 저장합니다. 이미지 URL은 사용 권한이 있는 이미지 주소만 사용하세요.

## 5. 보안 체크
- Supabase `anon` 키는 브라우저에 노출되는 공개 키이며 RLS 정책으로 데이터 접근을 제한합니다.
- `service_role` 키, DB 비밀번호, 개인 API 키를 GitHub에 올리지 마세요.
- 관리자 계정에는 강력하고 고유한 비밀번호를 사용하고 2단계 인증을 권장합니다.
- 고객에게 Roblox 비밀번호, 상품권 PIN, 인증코드를 요구하지 마세요.
- 이 템플릿은 실서비스 전 보안/개인정보/청소년 관련 법규 및 플랫폼 약관 검토가 필요합니다.

## 파일
- `index.html` — 화면 구조
- `style.css` — 반응형 다크 UI
- `app.js` — Supabase 인증/상품/요청/문의 기능
- `supabase-schema.sql` — 테이블 및 RLS 정책
