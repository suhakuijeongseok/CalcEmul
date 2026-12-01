# CalcEmul

CASIO AX-120ST의 외형과 주요 계산 기능을 재현한 계산기 에뮬레이터입니다. 같은 코드베이스를 웹 브라우저와 Android 앱에서 사용할 수 있습니다.

![CalcEmul 모바일 화면](mobile-preview.png)

## 주요 기능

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

## 웹 버전

별도의 빌드 과정 없이 정적 파일만으로 실행할 수 있습니다. 저장소를 내려받은 뒤 프로젝트 루트에서 간단한 HTTP 서버를 실행하세요.

```bash
python -m http.server 8000
```

브라우저에서 <http://localhost:8000>으로 접속하면 됩니다.

### GitHub Pages로 공개하기

이 저장소의 **Settings → Pages**에서 다음 항목을 선택합니다.

1. **Source**: `Deploy from a branch`
2. **Branch**: `main`
3. **Folder**: `/(root)`
4. **Save** 클릭

배포가 완료되면 아래 주소에서 사용할 수 있습니다.

<https://suhakuijeongseok.github.io/CalcEmul/>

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
├── index.html                 # 웹 화면
├── app.js                     # 계산 로직
├── style.css                  # 반응형 디자인
├── manifest.webmanifest       # PWA 설정
├── sw.js                      # 오프라인 캐시
├── CasioCalculator.apk        # 빌드된 Android 앱
└── app/
    └── src/main/
        ├── assets/            # Android 앱에 포함되는 웹 자산
        └── java/              # Android WebView 래퍼
```

웹 루트의 자산과 `app/src/main/assets/`의 자산은 동일하게 유지해야 Android 앱과 웹 버전이 같은 동작을 제공합니다.

## 화면 미리보기

| 세로형 태블릿 | 가로형 태블릿 |
| --- | --- |
| ![세로형 태블릿](tablet-portrait.png) | ![가로형 태블릿](tablet-landscape.png) |
