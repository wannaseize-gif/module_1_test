// 인증 관련 JavaScript

// 테스트용 사용자 데이터
const validUsers = [
    { username: 'admin', password: 'admin123' }
];

// 페이지 로드 시 실행
document.addEventListener('DOMContentLoaded', function() {
    // 이미 로그인되어 있는지 확인
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn === 'true') {
        window.location.href = 'dashboard.html';
        return;
    }

    // 로그인 폼 이벤트 리스너
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});

// 로그인 처리 함수
function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('error-message');

    // 입력값 검증
    if (!username || !password) {
        showError('사용자명과 비밀번호를 입력해주세요.');
        return;
    }

    // 사용자 인증
    const user = validUsers.find(u => u.username === username && u.password === password);

    if (user) {
        // 로그인 성공
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('username', username);

        // 성공 메시지 표시
        errorMessage.textContent = '로그인 성공! 이동 중...';
        errorMessage.style.color = '#27ae60';

        // 대시보드로 이동
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 500);
    } else {
        // 로그인 실패
        showError('사용자명 또는 비밀번호가 올바르지 않습니다.');
    }
}

// 에러 메시지 표시 함수
function showError(message) {
    const errorMessage = document.getElementById('error-message');
    errorMessage.textContent = message;
    errorMessage.style.color = '#e74c3c';

    // 입력 필드 흔들기 효과
    const loginBox = document.querySelector('.login-box');
    loginBox.style.animation = 'shake 0.5s';
    setTimeout(() => {
        loginBox.style.animation = '';
    }, 500);
}

// CSS 애니메이션 추가 (동적으로)
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);
