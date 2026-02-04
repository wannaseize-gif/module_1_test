// 게임 메인 로직
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // 캔버스 크기 설정
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // 게임 상태
        this.gameState = 'menu'; // menu, playing, paused, gameover
        this.player = null;
        this.enemies = [];
        this.projectiles = [];
        this.particles = [];
        this.expOrbs = [];
        this.boss = null;
        this.bossActive = false;

        // 게임 통계
        this.score = 0;
        this.kills = 0;
        this.gameTime = 0;
        this.lastTime = 0;
        this.lastBossKills = 0; // 마지막 보스 출현 시 킬 수

        // 적 생성 설정
        this.enemySpawnTimer = 0;
        this.enemySpawnRate = 1000; // 1초마다

        // 입력 처리
        this.keys = {};
        this.setupInput();

        // UI 요소
        this.setupUI();

        // 게임 루프 시작
        this.animate(0);
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
    }

    setupUI() {
        // 시작 버튼
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });

        // 재시작 버튼
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.startGame();
        });
    }

    startGame() {
        // 화면 숨기기
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('levelUpScreen').classList.add('hidden');

        // 게임 초기화
        this.gameState = 'playing';
        this.score = 0;
        this.kills = 0;
        this.gameTime = 0;
        this.enemies = [];
        this.projectiles = [];
        this.particles = [];
        this.expOrbs = [];
        this.enemySpawnTimer = 0;
        this.boss = null;
        this.bossActive = false;
        this.lastBossKills = 0;

        // 플레이어 생성
        this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);

        // UI 업데이트
        this.updateUI();
    }

    update(deltaTime) {
        if (this.gameState !== 'playing') return;

        // 게임 시간 업데이트
        this.gameTime += deltaTime;

        // 플레이어 업데이트
        this.player.update(this.keys, deltaTime, this.canvas);

        // 보스 출현 체크 (30마리마다)
        if (!this.bossActive && this.kills > 0 && this.kills % 30 === 0 && this.kills !== this.lastBossKills) {
            this.spawnBoss();
        }

        // 플레이어 자동 공격
        const targets = this.bossActive && this.boss ? [this.boss, ...this.enemies] : this.enemies;
        this.player.autoShoot(targets, this.projectiles, deltaTime);

        // 적 생성 (보스가 없을 때만)
        if (!this.bossActive) {
            this.spawnEnemies(deltaTime);
        }

        // 보스 업데이트
        if (this.bossActive && this.boss) {
            this.boss.update(this.player, deltaTime);
        }

        // 적 업데이트
        this.enemies.forEach(enemy => {
            enemy.update(this.player, deltaTime);
        });

        // 발사체 업데이트
        this.projectiles = this.projectiles.filter(proj => {
            proj.update(deltaTime);
            return !proj.isDead;
        });

        // 파티클 업데이트
        this.particles = this.particles.filter(particle => {
            particle.update(deltaTime);
            return particle.life > 0;
        });

        // 경험치 구슬 업데이트
        this.expOrbs = this.expOrbs.filter(orb => {
            orb.update(this.player, deltaTime);
            return !orb.collected;
        });

        // 충돌 감지
        this.checkCollisions();

        // UI 업데이트
        this.updateUI();

        // 게임 오버 체크
        if (this.player.health <= 0) {
            this.gameOver();
        }
    }

    spawnEnemies(deltaTime) {
        this.enemySpawnTimer += deltaTime;

        // 시간에 따라 스폰 속도 증가
        const spawnRate = Math.max(500, this.enemySpawnRate - (this.gameTime / 10000) * 100);

        if (this.enemySpawnTimer >= spawnRate) {
            this.enemySpawnTimer = 0;

            // 화면 밖에서 적 생성
            const side = Math.floor(Math.random() * 4);
            let x, y;

            switch(side) {
                case 0: // 위
                    x = Math.random() * this.canvas.width;
                    y = -50;
                    break;
                case 1: // 오른쪽
                    x = this.canvas.width + 50;
                    y = Math.random() * this.canvas.height;
                    break;
                case 2: // 아래
                    x = Math.random() * this.canvas.width;
                    y = this.canvas.height + 50;
                    break;
                case 3: // 왼쪽
                    x = -50;
                    y = Math.random() * this.canvas.height;
                    break;
            }

            this.enemies.push(new Enemy(x, y));
        }
    }

    spawnBoss() {
        this.bossActive = true;
        this.lastBossKills = this.kills;

        // 모든 일반 적 제거
        this.enemies = [];

        // 보스를 화면 상단 중앙에서 생성
        this.boss = new Boss(this.canvas.width / 2, -100);

        // 보스 등장 알림
        this.createParticles(this.canvas.width / 2, this.canvas.height / 2, '⚠️');
    }

    checkCollisions() {
        // 발사체와 보스 충돌
        if (this.bossActive && this.boss) {
            this.projectiles.forEach(proj => {
                if (proj.isDead || this.boss.isDead) return;

                const dx = proj.x - this.boss.x;
                const dy = proj.y - this.boss.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < proj.size + this.boss.size) {
                    proj.isDead = true;
                    this.boss.takeDamage(proj.damage);

                    // 파티클 생성
                    this.createParticles(this.boss.x, this.boss.y, '💥');

                    if (this.boss.isDead) {
                        this.kills++;
                        this.score += this.boss.expValue;

                        // 경험치 구슬 대량 생성
                        for (let i = 0; i < 10; i++) {
                            const offsetX = (Math.random() - 0.5) * 100;
                            const offsetY = (Math.random() - 0.5) * 100;
                            this.expOrbs.push(new ExpOrb(
                                this.boss.x + offsetX,
                                this.boss.y + offsetY,
                                this.boss.expValue / 10
                            ));
                        }

                        // 보스 격파 파티클
                        for (let i = 0; i < 20; i++) {
                            this.createParticles(this.boss.x, this.boss.y, '🎉');
                        }

                        // 보스 제거 및 업그레이드 화면 표시
                        this.bossActive = false;
                        this.boss = null;
                        this.showUpgradeScreen();
                    }
                }
            });

            // 보스와 플레이어 충돌
            if (this.boss && !this.boss.isDead) {
                const dx = this.player.x - this.boss.x;
                const dy = this.player.y - this.boss.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.player.size + this.boss.size) {
                    this.player.takeDamage(this.boss.damage);
                    this.createParticles(this.player.x, this.player.y, '💔');
                }
            }
        }

        // 발사체와 적 충돌
        this.projectiles.forEach(proj => {
            this.enemies.forEach((enemy, enemyIndex) => {
                if (proj.isDead || enemy.isDead) return;

                const dx = proj.x - enemy.x;
                const dy = proj.y - enemy.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < proj.size + enemy.size) {
                    proj.isDead = true;
                    enemy.takeDamage(proj.damage);

                    // 파티클 생성
                    this.createParticles(enemy.x, enemy.y, '💥');

                    if (enemy.isDead) {
                        this.kills++;
                        this.score += enemy.expValue;

                        // 경험치 구슬 생성
                        this.expOrbs.push(new ExpOrb(enemy.x, enemy.y, enemy.expValue));

                        // 적 제거
                        this.enemies.splice(enemyIndex, 1);
                    }
                }
            });
        });

        // 적과 플레이어 충돌
        this.enemies.forEach(enemy => {
            if (enemy.isDead) return;

            const dx = this.player.x - enemy.x;
            const dy = this.player.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.player.size + enemy.size) {
                this.player.takeDamage(enemy.damage);
                this.createParticles(this.player.x, this.player.y, '💔');
            }
        });
    }

    createParticles(x, y, emoji) {
        for (let i = 0; i < 5; i++) {
            this.particles.push(new Particle(x, y, emoji));
        }
    }

    updateUI() {
        // 체력
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        document.getElementById('healthBar').style.width = healthPercent + '%';
        document.getElementById('healthText').textContent =
            Math.max(0, Math.floor(this.player.health)) + '/' + this.player.maxHealth;

        // 레벨
        document.getElementById('levelText').textContent = this.player.level;

        // 경험치
        const expPercent = (this.player.exp / this.player.expToNextLevel) * 100;
        document.getElementById('expBar').style.width = expPercent + '%';

        // 시간
        const minutes = Math.floor(this.gameTime / 60000);
        const seconds = Math.floor((this.gameTime % 60000) / 1000);
        document.getElementById('timeText').textContent =
            minutes + ':' + seconds.toString().padStart(2, '0');

        // 처치 수
        document.getElementById('killText').textContent = this.kills;
    }

    gameOver() {
        this.gameState = 'gameover';

        // 최종 통계 표시
        const minutes = Math.floor(this.gameTime / 60000);
        const seconds = Math.floor((this.gameTime % 60000) / 1000);
        document.getElementById('finalTime').textContent =
            minutes + ':' + seconds.toString().padStart(2, '0');
        document.getElementById('finalKills').textContent = this.kills;
        document.getElementById('finalLevel').textContent = this.player.level;

        // 게임 오버 화면 표시
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }

    showUpgradeScreen() {
        this.gameState = 'paused';

        // 업그레이드 옵션 생성
        const upgrades = [
            {
                name: '🗡️ 공격력 강화',
                description: '공격력 +5 증가',
                apply: () => {
                    this.player.damage += 5;
                }
            },
            {
                name: '⚡ 공격 속도',
                description: '공격 속도 20% 증가',
                apply: () => {
                    this.player.attackSpeed = Math.max(100, this.player.attackSpeed - 50);
                }
            },
            {
                name: '❤️ 최대 체력',
                description: '최대 체력 +30, 체력 완전 회복',
                apply: () => {
                    this.player.maxHealth += 30;
                    this.player.health = this.player.maxHealth;
                }
            },
            {
                name: '🏃 이동 속도',
                description: '이동 속도 20% 증가',
                apply: () => {
                    this.player.speed += 40;
                }
            },
            {
                name: '🎯 발사체 속도',
                description: '발사체 속도 +100 증가',
                apply: () => {
                    this.player.projectileSpeed += 100;
                }
            }
        ];

        // 랜덤하게 3개 선택
        const shuffled = upgrades.sort(() => Math.random() - 0.5);
        const selectedUpgrades = shuffled.slice(0, 3);

        // 업그레이드 옵션 UI 생성
        const upgradeOptions = document.getElementById('upgradeOptions');
        upgradeOptions.innerHTML = '';

        selectedUpgrades.forEach(upgrade => {
            const button = document.createElement('button');
            button.className = 'upgrade-btn';
            button.innerHTML = `<strong>${upgrade.name}</strong><span>${upgrade.description}</span>`;
            button.addEventListener('click', () => {
                upgrade.apply();
                this.resumeGame();
            });
            upgradeOptions.appendChild(button);
        });

        // 업그레이드 화면 표시
        document.getElementById('levelUpScreen').classList.remove('hidden');
    }

    resumeGame() {
        document.getElementById('levelUpScreen').classList.add('hidden');
        this.gameState = 'playing';
    }

    draw() {
        // 배경
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.gameState === 'playing' || this.gameState === 'paused') {
            // 경험치 구슬 그리기
            this.expOrbs.forEach(orb => orb.draw(this.ctx));

            // 적 그리기
            this.enemies.forEach(enemy => enemy.draw(this.ctx));

            // 보스 그리기
            if (this.bossActive && this.boss) {
                this.boss.draw(this.ctx);
                this.drawBossHealthBar();
            }

            // 발사체 그리기
            this.projectiles.forEach(proj => proj.draw(this.ctx));

            // 플레이어 그리기
            if (this.player) {
                this.player.draw(this.ctx);
            }

            // 파티클 그리기
            this.particles.forEach(particle => particle.draw(this.ctx));
        }
    }

    drawBossHealthBar() {
        if (!this.boss) return;

        const barWidth = 400;
        const barHeight = 30;
        const x = (this.canvas.width - barWidth) / 2;
        const y = 80;

        // 배경
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(x - 10, y - 10, barWidth + 20, barHeight + 20);

        // 보스 이름
        this.ctx.fillStyle = '#ff0000';
        this.ctx.font = 'bold 16px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('👑 BOSS 👑', this.canvas.width / 2, y - 15);

        // 체력 바 배경
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x, y, barWidth, barHeight);

        // 체력 바
        const healthPercent = this.boss.health / this.boss.maxHealth;
        this.ctx.fillStyle = '#ff0000';
        this.ctx.fillRect(x, y, barWidth * healthPercent, barHeight);

        // 테두리
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, barWidth, barHeight);

        // 체력 텍스트
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.fillText(
            Math.floor(this.boss.health) + ' / ' + this.boss.maxHealth,
            this.canvas.width / 2,
            y + barHeight / 2 + 5
        );
    }

    animate(currentTime) {
        requestAnimationFrame((time) => this.animate(time));

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.draw();
    }
}

// 플레이어 클래스
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 20;
        this.speed = 200; // 픽셀/초
        this.health = 100;
        this.maxHealth = 100;
        this.level = 1;
        this.exp = 0;
        this.expToNextLevel = 10;

        // 공격 설정
        this.damage = 10;
        this.attackSpeed = 500; // 밀리초
        this.attackTimer = 0;
        this.projectileSpeed = 400;

        this.emoji = '🧙‍♂️';
    }

    update(keys, deltaTime, canvas) {
        const movement = (this.speed * deltaTime) / 1000;

        // 이동
        if (keys['w'] || keys['arrowup']) {
            this.y = Math.max(this.size, this.y - movement);
        }
        if (keys['s'] || keys['arrowdown']) {
            this.y = Math.min(canvas.height - this.size, this.y + movement);
        }
        if (keys['a'] || keys['arrowleft']) {
            this.x = Math.max(this.size, this.x - movement);
        }
        if (keys['d'] || keys['arrowright']) {
            this.x = Math.min(canvas.width - this.size, this.x + movement);
        }
    }

    autoShoot(enemies, projectiles, deltaTime) {
        this.attackTimer += deltaTime;

        if (this.attackTimer >= this.attackSpeed && enemies.length > 0) {
            this.attackTimer = 0;

            // 가장 가까운 적 찾기
            let closestEnemy = null;
            let closestDistance = Infinity;

            enemies.forEach(enemy => {
                const dx = enemy.x - this.x;
                const dy = enemy.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestEnemy = enemy;
                }
            });

            if (closestEnemy) {
                // 발사체 생성
                const angle = Math.atan2(closestEnemy.y - this.y, closestEnemy.x - this.x);
                projectiles.push(new Projectile(
                    this.x,
                    this.y,
                    angle,
                    this.projectileSpeed,
                    this.damage
                ));
            }
        }
    }

    takeDamage(damage) {
        this.health = Math.max(0, this.health - damage);
    }

    gainExp(amount) {
        this.exp += amount;

        if (this.exp >= this.expToNextLevel) {
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.exp = 0;
        this.expToNextLevel = Math.floor(this.expToNextLevel * 1.5);

        // 체력 회복
        this.health = Math.min(this.maxHealth, this.health + 20);

        // 능력치 자동 증가
        this.damage += 2;
        this.maxHealth += 10;
        this.attackSpeed = Math.max(200, this.attackSpeed - 20);

        console.log('레벨 업! 레벨:', this.level);
    }

    draw(ctx) {
        ctx.font = `${this.size * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);
    }
}

// 적 클래스
class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 15;
        this.speed = 50 + Math.random() * 50;
        this.health = 20;
        this.maxHealth = 20;
        this.damage = 5;
        this.expValue = 5;
        this.isDead = false;

        const emojis = ['👻', '💀', '🧟', '👹', '👺'];
        this.emoji = emojis[Math.floor(Math.random() * emojis.length)];
    }

    update(player, deltaTime) {
        // 플레이어를 향해 이동
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            const movement = (this.speed * deltaTime) / 1000;
            this.x += (dx / distance) * movement;
            this.y += (dy / distance) * movement;
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        if (this.health <= 0) {
            this.isDead = true;
        }
    }

    draw(ctx) {
        ctx.font = `${this.size * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);

        // 체력 바
        if (this.health < this.maxHealth) {
            const barWidth = 30;
            const barHeight = 4;
            const healthPercent = this.health / this.maxHealth;

            ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
            ctx.fillRect(this.x - barWidth/2, this.y - this.size - 10, barWidth, barHeight);

            ctx.fillStyle = '#00ff00';
            ctx.fillRect(this.x - barWidth/2, this.y - this.size - 10, barWidth * healthPercent, barHeight);
        }
    }
}

// 보스 클래스
class Boss extends Enemy {
    constructor(x, y) {
        super(x, y);
        this.size = 40;
        this.speed = 30;
        this.health = 300;
        this.maxHealth = 300;
        this.damage = 15;
        this.expValue = 100;
        this.emoji = '👹';

        // 보스 패턴
        this.patternTimer = 0;
        this.patternInterval = 2000; // 2초마다 패턴 변경
        this.currentPattern = 0;
    }

    update(player, deltaTime) {
        this.patternTimer += deltaTime;

        // 패턴 변경
        if (this.patternTimer >= this.patternInterval) {
            this.patternTimer = 0;
            this.currentPattern = (this.currentPattern + 1) % 3;
        }

        // 패턴에 따른 이동
        switch(this.currentPattern) {
            case 0: // 직선 추적
                super.update(player, deltaTime);
                break;
            case 1: // 원형 이동
                this.x += Math.cos(this.patternTimer / 500) * 2;
                this.y += Math.sin(this.patternTimer / 500) * 2;
                // 플레이어 방향으로 천천히 이동
                const dx1 = player.x - this.x;
                const dy1 = player.y - this.y;
                const dist1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
                if (dist1 > 0) {
                    const movement1 = (this.speed * 0.3 * deltaTime) / 1000;
                    this.x += (dx1 / dist1) * movement1;
                    this.y += (dy1 / dist1) * movement1;
                }
                break;
            case 2: // 좌우 이동하며 추적
                this.x += Math.sin(this.patternTimer / 200) * 3;
                const dx2 = player.x - this.x;
                const dy2 = player.y - this.y;
                const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
                if (dist2 > 0) {
                    const movement2 = (this.speed * 0.5 * deltaTime) / 1000;
                    this.x += (dx2 / dist2) * movement2;
                    this.y += (dy2 / dist2) * movement2;
                }
                break;
        }

        // 화면 경계 체크
        this.x = Math.max(this.size, Math.min(window.innerWidth - this.size, this.x));
        this.y = Math.max(this.size, Math.min(window.innerHeight - this.size, this.y));
    }

    draw(ctx) {
        // 보스 크기가 크므로 더 큰 이모지로 그리기
        ctx.font = `${this.size * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 깜빡이는 효과
        if (this.health < this.maxHealth * 0.3) {
            ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 100) * 0.5;
        }

        ctx.fillText(this.emoji, this.x, this.y);
        ctx.globalAlpha = 1;

        // 왕관 표시
        ctx.font = '30px Arial';
        ctx.fillText('👑', this.x, this.y - this.size - 10);
    }
}

// 발사체 클래스
class Projectile {
    constructor(x, y, angle, speed, damage) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = speed;
        this.damage = damage;
        this.size = 8;
        this.isDead = false;
        this.emoji = '✨';

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    update(deltaTime) {
        this.x += (this.vx * deltaTime) / 1000;
        this.y += (this.vy * deltaTime) / 1000;

        // 화면 밖으로 나가면 제거
        if (this.x < -50 || this.x > window.innerWidth + 50 ||
            this.y < -50 || this.y > window.innerHeight + 50) {
            this.isDead = true;
        }
    }

    draw(ctx) {
        ctx.font = `${this.size * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);
    }
}

// 파티클 클래스
class Particle {
    constructor(x, y, emoji) {
        this.x = x;
        this.y = y;
        this.emoji = emoji;
        this.vx = (Math.random() - 0.5) * 100;
        this.vy = (Math.random() - 0.5) * 100;
        this.life = 1;
        this.decay = 2;
        this.size = 10;
    }

    update(deltaTime) {
        this.x += (this.vx * deltaTime) / 1000;
        this.y += (this.vy * deltaTime) / 1000;
        this.life -= (this.decay * deltaTime) / 1000;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life;
        ctx.font = `${this.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);
        ctx.globalAlpha = 1;
    }
}

// 경험치 구슬 클래스
class ExpOrb {
    constructor(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.size = 8;
        this.collected = false;
        this.magnetRange = 100;
        this.emoji = '💎';
    }

    update(player, deltaTime) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 플레이어가 가까우면 자석처럼 끌어당김
        if (distance < this.magnetRange) {
            const speed = 300;
            const movement = (speed * deltaTime) / 1000;
            this.x += (dx / distance) * movement;
            this.y += (dy / distance) * movement;
        }

        // 플레이어와 충돌하면 수집
        if (distance < player.size + this.size) {
            player.gainExp(this.value);
            this.collected = true;
        }
    }

    draw(ctx) {
        ctx.font = `${this.size * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);
    }
}

// 게임 시작
const game = new Game();
