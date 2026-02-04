// 대시보드 메인 JavaScript

// 페이지 로드 시 실행
document.addEventListener('DOMContentLoaded', function() {
    // 로그인 상태 확인
    checkAuth();

    // 사용자명 표시
    displayUsername();

    // 로그아웃 버튼 이벤트 리스너
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // 네비게이션 이벤트 리스너
    setupNavigation();

    // 차트 초기화
    initCharts();
});

// 인증 상태 확인
function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
        // 로그인되지 않았으면 로그인 페이지로 이동
        window.location.href = 'index.html';
    }
}

// 사용자명 표시
function displayUsername() {
    const username = localStorage.getItem('username');
    const usernameDisplay = document.getElementById('username-display');
    if (usernameDisplay && username) {
        usernameDisplay.textContent = username;
    }
}

// 로그아웃 처리
function handleLogout() {
    // 확인 메시지
    if (confirm('로그아웃 하시겠습니까?')) {
        // 로컬 스토리지 초기화
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('username');

        // 로그인 페이지로 이동
        window.location.href = 'index.html';
    }
}

// 네비게이션 설정
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');

    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();

            // 모든 항목에서 active 클래스 제거
            navItems.forEach(nav => nav.classList.remove('active'));

            // 클릭된 항목에 active 클래스 추가
            this.classList.add('active');

            // 페이지 제목 업데이트
            const pageTitle = this.querySelector('span:last-child').textContent;
            document.querySelector('.top-header h1').textContent = pageTitle;

            // 여기에 각 메뉴에 따른 콘텐츠 로드 로직 추가 가능
            console.log(pageTitle + ' 페이지로 이동');
        });
    });
}

// 통계 데이터 업데이트 함수 (선택사항)
function updateStats() {
    // 실제 API 호출로 대체 가능
    const stats = {
        users: Math.floor(Math.random() * 2000),
        posts: Math.floor(Math.random() * 1000),
        comments: Math.floor(Math.random() * 5000),
        visitors: Math.floor(Math.random() * 1000)
    };

    // DOM 업데이트
    const statNumbers = document.querySelectorAll('.stat-number');
    if (statNumbers.length >= 4) {
        statNumbers[0].textContent = stats.users.toLocaleString();
        statNumbers[1].textContent = stats.posts.toLocaleString();
        statNumbers[2].textContent = stats.comments.toLocaleString();
        statNumbers[3].textContent = stats.visitors.toLocaleString();
    }
}

// 일정 시간마다 통계 업데이트 (선택사항)
// setInterval(updateStats, 30000); // 30초마다 업데이트

// 차트 초기화
let trafficData = {
    time: [],
    normal: [],
    suspicious: [],
    blocked: []
};

function initCharts() {
    createTrafficChart3D();
    createAttackTypeChart3D();
    createRegionChart3D();

    // 실시간 데이터 업데이트 (5초마다)
    setInterval(updateTrafficChart3D, 5000);
}

// 3D 트래픽 추이 차트
function createTrafficChart3D() {
    const container = document.getElementById('trafficChart');
    if (!container) return;

    // 초기 데이터 생성 (최근 24시간)
    for (let i = 23; i >= 0; i--) {
        trafficData.time.push(i);
        trafficData.normal.push(Math.floor(Math.random() * 500) + 1000);
        trafficData.suspicious.push(Math.floor(Math.random() * 100) + 50);
        trafficData.blocked.push(Math.floor(Math.random() * 50) + 20);
    }

    // 3D Bar Chart로 변경
    const trace1 = {
        x: trafficData.time,
        y: Array(trafficData.time.length).fill('정상'),
        z: trafficData.normal,
        type: 'bar3d',
        marker: {
            color: trafficData.normal,
            colorscale: [[0, '#27ae60'], [1, '#1e8449']],
            showscale: false,
            opacity: 0.8
        },
        name: '정상 트래픽'
    };

    const trace2 = {
        x: trafficData.time,
        y: Array(trafficData.time.length).fill('의심'),
        z: trafficData.suspicious,
        type: 'bar3d',
        marker: {
            color: trafficData.suspicious,
            colorscale: [[0, '#f39c12'], [1, '#d68910']],
            showscale: false,
            opacity: 0.8
        },
        name: '의심스러운 트래픽'
    };

    const trace3 = {
        x: trafficData.time,
        y: Array(trafficData.time.length).fill('차단'),
        z: trafficData.blocked,
        type: 'bar3d',
        marker: {
            color: trafficData.blocked,
            colorscale: [[0, '#e74c3c'], [1, '#c0392b']],
            showscale: false,
            opacity: 0.8
        },
        name: '차단된 트래픽'
    };

    // Plotly는 bar3d를 직접 지원하지 않으므로 mesh3d나 surface를 사용
    // 대신 scatter3d를 bar처럼 보이게 만들기
    const bars = [];

    // 각 시간대별로 3가지 트래픽 타입의 막대 생성
    trafficData.time.forEach((time, idx) => {
        // 정상 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0, 0, 0.3, 0.3, 0],
            z: [0, trafficData.normal[idx], trafficData.normal[idx], 0, 0],
            surfaceaxis: 0,
            line: { color: '#27ae60', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '정상 트래픽' : '',
            legendgroup: 'normal',
            hovertemplate: `시간: ${time}시간 전<br>정상: ${trafficData.normal[idx]}<extra></extra>`
        });

        // 의심스러운 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0.35, 0.35, 0.65, 0.65, 0.35],
            z: [0, trafficData.suspicious[idx], trafficData.suspicious[idx], 0, 0],
            line: { color: '#f39c12', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '의심스러운 트래픽' : '',
            legendgroup: 'suspicious',
            hovertemplate: `시간: ${time}시간 전<br>의심: ${trafficData.suspicious[idx]}<extra></extra>`
        });

        // 차단된 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0.7, 0.7, 1.0, 1.0, 0.7],
            z: [0, trafficData.blocked[idx], trafficData.blocked[idx], 0, 0],
            line: { color: '#e74c3c', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '차단된 트래픽' : '',
            legendgroup: 'blocked',
            hovertemplate: `시간: ${time}시간 전<br>차단: ${trafficData.blocked[idx]}<extra></extra>`
        });
    });

    const layout = {
        scene: {
            xaxis: {
                title: '시간 (시간 전)',
                autorange: 'reversed',
                showgrid: true,
                gridcolor: 'rgba(128, 128, 128, 0.2)'
            },
            yaxis: {
                title: '트래픽 유형',
                tickmode: 'array',
                tickvals: [0.15, 0.5, 0.85],
                ticktext: ['정상', '의심', '차단'],
                showgrid: true,
                gridcolor: 'rgba(128, 128, 128, 0.2)'
            },
            zaxis: {
                title: '트래픽 량',
                showgrid: true,
                gridcolor: 'rgba(128, 128, 128, 0.2)'
            },
            camera: {
                eye: { x: 1.8, y: 1.8, z: 1.2 }
            },
            bgcolor: 'rgba(240, 240, 240, 0.5)'
        },
        margin: { l: 0, r: 0, b: 0, t: 30 },
        paper_bgcolor: 'rgba(255, 255, 255, 1)',
        showlegend: true,
        legend: {
            x: 0.02,
            y: 0.98,
            bgcolor: 'rgba(255, 255, 255, 0.8)'
        }
    };

    Plotly.newPlot(container, bars, layout, {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToAdd: ['pan3d', 'orbitRotation'],
        modeBarButtonsToRemove: ['toImage']
    });
}

// 3D 트래픽 차트 실시간 업데이트
function updateTrafficChart3D() {
    const container = document.getElementById('trafficChart');
    if (!container) return;

    // 새로운 데이터 추가
    const newNormal = Math.floor(Math.random() * 500) + 1000;
    const newSuspicious = Math.floor(Math.random() * 100) + 50;
    const newBlocked = Math.floor(Math.random() * 50) + 20;

    // 첫 번째 데이터 제거
    trafficData.time.shift();
    trafficData.normal.shift();
    trafficData.suspicious.shift();
    trafficData.blocked.shift();

    // 새 데이터 추가
    trafficData.time.push(0);
    trafficData.normal.push(newNormal);
    trafficData.suspicious.push(newSuspicious);
    trafficData.blocked.push(newBlocked);

    // 시간 값 업데이트 (모든 값을 1씩 증가)
    for (let i = 0; i < trafficData.time.length - 1; i++) {
        trafficData.time[i] = trafficData.time[i] + 1;
    }

    // 전체 차트 다시 그리기
    const bars = [];

    trafficData.time.forEach((time, idx) => {
        // 정상 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0, 0, 0.3, 0.3, 0],
            z: [0, trafficData.normal[idx], trafficData.normal[idx], 0, 0],
            line: { color: '#27ae60', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '정상 트래픽' : '',
            legendgroup: 'normal',
            hovertemplate: `시간: ${time}시간 전<br>정상: ${trafficData.normal[idx]}<extra></extra>`
        });

        // 의심스러운 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0.35, 0.35, 0.65, 0.65, 0.35],
            z: [0, trafficData.suspicious[idx], trafficData.suspicious[idx], 0, 0],
            line: { color: '#f39c12', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '의심스러운 트래픽' : '',
            legendgroup: 'suspicious',
            hovertemplate: `시간: ${time}시간 전<br>의심: ${trafficData.suspicious[idx]}<extra></extra>`
        });

        // 차단된 트래픽 막대
        bars.push({
            type: 'scatter3d',
            mode: 'lines',
            x: [time, time, time, time, time],
            y: [0.7, 0.7, 1.0, 1.0, 0.7],
            z: [0, trafficData.blocked[idx], trafficData.blocked[idx], 0, 0],
            line: { color: '#e74c3c', width: 8 },
            showlegend: idx === 0,
            name: idx === 0 ? '차단된 트래픽' : '',
            legendgroup: 'blocked',
            hovertemplate: `시간: ${time}시간 전<br>차단: ${trafficData.blocked[idx]}<extra></extra>`
        });
    });

    Plotly.react(container, bars);
}

// 3D 공격 유형 분포 차트
function createAttackTypeChart3D() {
    const container = document.getElementById('attackTypeChart');
    if (!container) return;

    const data = [{
        labels: ['SQL Injection', 'XSS', 'DDoS', 'Brute Force', '기타'],
        values: [35, 25, 20, 15, 5],
        type: 'pie',
        hole: 0.4,
        marker: {
            colors: ['#e74c3c', '#f39c12', '#9b59b6', '#3498db', '#95a5a6'],
            line: {
                color: '#fff',
                width: 2
            }
        },
        textinfo: 'label+percent',
        textposition: 'outside',
        automargin: true,
        pull: [0.1, 0, 0, 0, 0] // 첫 번째 조각 강조
    }];

    const layout = {
        margin: { l: 20, r: 20, b: 20, t: 20 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        showlegend: true,
        legend: {
            orientation: 'v',
            x: 1.1,
            y: 0.5
        }
    };

    Plotly.newPlot(container, data, layout, {
        responsive: true,
        displayModeBar: false
    });
}

// 3D 위험 지역 차트
function createRegionChart3D() {
    const container = document.getElementById('regionChart');
    if (!container) return;

    const data = [{
        x: ['중국', '러시아', '미국', '브라질', '인도'],
        y: [450, 320, 180, 150, 120],
        z: [1, 1, 1, 1, 1],
        type: 'bar3d',
        marker: {
            color: ['#e74c3c', '#e67e22', '#f39c12', '#f1c40f', '#2ecc71'],
            line: {
                color: 'rgba(255, 255, 255, 0.5)',
                width: 2
            }
        }
    }];

    // 3D Bar는 scatter3d로 시뮬레이션
    const trace = {
        x: ['중국', '러시아', '미국', '브라질', '인도'],
        y: [450, 320, 180, 150, 120],
        type: 'bar',
        marker: {
            color: [450, 320, 180, 150, 120],
            colorscale: [
                [0, '#2ecc71'],
                [0.25, '#f1c40f'],
                [0.5, '#f39c12'],
                [0.75, '#e67e22'],
                [1, '#e74c3c']
            ],
            line: {
                color: 'rgba(255, 255, 255, 0.8)',
                width: 2
            }
        }
    };

    const layout = {
        margin: { l: 50, r: 20, b: 50, t: 20 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        xaxis: {
            title: '국가',
            showgrid: false
        },
        yaxis: {
            title: '공격 시도 횟수',
            showgrid: true,
            gridcolor: 'rgba(128, 128, 128, 0.2)'
        },
        showlegend: false
    };

    Plotly.newPlot(container, [trace], layout, {
        responsive: true,
        displayModeBar: false
    });
}
