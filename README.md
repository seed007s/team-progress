# EduFlow V2

학교 프로젝트 수업에서 학생의 단계별 진행 상황을 실시간으로 확인하고
교사가 승인 또는 반려할 수 있는 Firebase 기반 웹앱입니다.

## 포함 기능

- 관리자 로그인
- 활동 단계 수정
- 교실 추가 및 삭제
- 교실별 팀 수 설정
- 학생 완료 요청
- 교사 승인 및 반려
- 교사 전체 현황표
- 팀별 진행률
- 단계별 진행률
- 여러 기기 실시간 동기화

## 파일

- index.html
- admin.html / admin.js
- teacher.html / teacher.js
- student.html / student.js
- firebase-config.js
- firebase-app.js
- styles.css
- firestore.rules

## 중요 설정

교사 이메일은 `seeddawon@gmail.com`으로 설정되어 있습니다.

Firebase Authentication의 사용자 메뉴에서
같은 이메일 주소로 교사 계정을 직접 생성해야 합니다.

Firestore 규칙 메뉴에 `firestore.rules` 내용을 붙여넣고 게시해야 합니다.
