# CalcEmul

CASIO 계산기의 외형과 주요 계산 기능을 재현한 웹 계산기 모음입니다. 첫 화면에서 지원 모델을 선택할 수 있습니다.

## 지원 모델

### CASIO AX-120ST

- 최대 12자리 표시
- 사칙연산과 연속 계산
- 백분율, 제곱근, 부호 변경, 마크업(MU)
- 메모리 계산: `MC`, `MR`, `M+`, `M-`
- 총합 계산: `GT`
- 소수점 자릿수 설정: `F`, `4`, `2`, `1`, `0`, `ADD2`
- 반올림 방식 설정: `CUT`, `UP`, `5/4`
- 키보드 입력 지원
- 반응형 모바일·태블릿 레이아웃
- PWA 및 오프라인 캐시 지원
- Android WebView 앱 지원

### CASIO fx-570ES PLUS 2 (2nd edition)

- COMP, CMPLX, STAT, BASE-N, EQN, MATRIX, TABLE, VECTOR 모드
- 삼각·쌍곡선·로그·지수·조합·순열·분수 변환
- 수치 적분, 미분, Σ, SOLVE
- 2원/3원 연립방정식, 2차/3차방정식
- 일변수 통계와 선형 회귀 계산 엔진
- 최대 3×3 행렬 및 2·3차원 벡터 계산
- 과학 상수, 단위 변환, 진법 변환 및 비트 연산 계산 엔진

## 웹 버전

 아래 주소에서 사용할 수 있습니다.

<https://suhakuijeongseok.github.io/CalcEmul/>
또는
<https://calculator.dshs.dev/>

## Android 버전

- 앱 버전: `1.1.0`
- 최소 지원 버전: Android 6.0 (API 23)
- 대상 SDK: Android API 35

미리 빌드된 APK는 [CasioCalculator.apk](CasioCalculator.apk)에서 받을 수 있습니다. GitHub 외부에서 받은 APK를 설치할 때는 Android 설정에서 해당 브라우저 또는 파일 관리자의 **알 수 없는 앱 설치** 권한이 필요할 수 있습니다.

### 소스에서 빌드하기

JDK 17, Android SDK 35, Gradle이 설치된 환경에서 다음 명령을 실행합니다.

```bash
gradle assembleDebug
```

빌드된 APK는 `app/build/outputs/apk/debug/`에 생성됩니다.

> 현재 `release` 빌드도 개발용 디버그 키로 서명되도록 설정되어 있습니다. 공식 배포 전에는 별도의 릴리스 서명 키를 설정하세요.

## 키보드 조작

| 키 | 동작 |
| --- | --- |
| `0`–`9` | 숫자 입력 |
| `+`, `-`, `*`, `/` | 연산자 입력 |
| `Enter`, `=` | 계산 실행 |
| `.` | 소수점 입력 |
| `%` | 백분율 계산 |
| `Backspace` | 마지막 숫자 삭제 |
| `Escape` | 전체 초기화 |

## 프로젝트 구조

```text
CalcEmul/
├── index.html                 # 모델 선택 화면
├── ax120.html                 # AX-120ST 화면
├── app.js / style.css         # AX-120ST 로직과 디자인
├── fx570.html / fx570.css     # fx-570ES PLUS 2 화면과 디자인
├── fx570.js                   # fx-570ES PLUS 2 UI 제어
├── fx570-engine.js            # 공학 계산 엔진
├── manifest.webmanifest       # PWA 설정
├── sw.js                      # 오프라인 캐시
├── CasioCalculator.apk        # 빌드된 Android 앱
└── app/
    └── src/main/
        ├── assets/            # Android 앱에 포함되는 웹 자산
        └── java/              # Android WebView 래퍼
```

Android 앱은 현재 AX-120ST 화면을 내장하고 있으며, 웹 버전에서는 두 모델을 모두 선택할 수 있습니다.

## 화면 미리보기

| 세로형 태블릿 | 가로형 태블릿 |
| --- | --- |
| ![세로형 태블릿](tablet-portrait.png) | ![가로형 태블릿](tablet-landscape.png) |
