document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // --- GAME STATE AND PROPERTIES ---

    let score = 0;
    let totalBricks = 0;

    // Ball properties (now an array to handle multi-ball)
    let balls = [];

    // Paddle properties
    const originalPaddleWidth = 150;
    let paddle = {
        height: 10,
        width: originalPaddleWidth,
        x: (canvas.width - originalPaddleWidth) / 2
    };

    // Brick properties
    const brick = {
        rowCount: 5,
        columnCount: 9,
        width: 75,
        height: 20,
        padding: 10,
        offsetTop: 30,
        offsetLeft: 30,
        colors: ['#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF', '#9BF6FF']
    };
    totalBricks = brick.rowCount * brick.columnCount;
    
    // Power-up properties
    let powerUps = [];
    const powerUpTypes = [
        { type: 'longPaddle', color: '#9BF6FF', symbol: 'L' },
        { type: 'multiBall', color: '#FFD6A5', symbol: 'M' },
        { type: 'slowBall', color: '#CAFFBF', symbol: 'S' }
    ];

    // Create bricks
    const bricks = [];
    for (let c = 0; c < brick.columnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brick.rowCount; r++) {
            bricks[c][r] = { x: 0, y: 0, status: 1 };
        }
    }
    
    // --- UTILITY FUNCTIONS ---
    
    function createBall(x, y, dx, dy) {
        return { x, y, dx, dy, radius: 10 };
    }

    function resetGame() {
        balls = [createBall(canvas.width / 2, canvas.height - 30, 4, -4)];
        paddle.x = (canvas.width - paddle.width) / 2;
    }

    // --- DRAWING FUNCTIONS ---

    function drawBalls() {
        balls.forEach(ball => {
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.closePath();
        });
    }

    function drawPaddle() {
        ctx.beginPath();
        ctx.rect(paddle.x, canvas.height - paddle.height, paddle.width, paddle.height);
        ctx.fillStyle = '#0095DD';
        ctx.fill();
        ctx.closePath();
    }

    function drawBricks() {
        for (let c = 0; c < brick.columnCount; c++) {
            for (let r = 0; r < brick.rowCount; r++) {
                if (bricks[c][r].status === 1) {
                    const brickX = (c * (brick.width + brick.padding)) + brick.offsetLeft;
                    const brickY = (r * (brick.height + brick.padding)) + brick.offsetTop;
                    bricks[c][r].x = brickX;
                    bricks[c][r].y = brickY;
                    ctx.beginPath();
                    ctx.rect(brickX, brickY, brick.width, brick.height);
                    ctx.fillStyle = brick.colors[r];
                    ctx.fill();
                    ctx.closePath();
                }
            }
        }
    }
    
    function drawScore() {
        ctx.font = '20px Arial';
        ctx.fillStyle = '#fff';
        ctx.fillText('Score: ' + score, 8, 20);
    }
    
    function drawPowerUps() {
        powerUps.forEach(p => {
            ctx.beginPath();
            ctx.rect(p.x, p.y, 20, 20);
            ctx.fillStyle = p.color;
            ctx.fill();
            ctx.font = 'bold 16px Arial';
            ctx.fillStyle = '#000';
            ctx.fillText(p.symbol, p.x + 4, p.y + 16);
            ctx.closePath();
        });
    }
    
    // --- POWER-UP LOGIC ---

    function spawnPowerUp(x, y) {
        // 30% chance to spawn a power-up
        if (Math.random() < 0.3) {
            const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
            powerUps.push({
                x,
                y,
                dy: 2,
                ...randomType
            });
        }
    }
    
    function activatePowerUp(type) {
        // Deactivate any existing powerups first to prevent stacking issues
        deactivatePowerUps();

        if (type === 'longPaddle') {
            paddle.width = originalPaddleWidth * 1.5;
            setTimeout(deactivatePowerUps, 10000);
        } else if (type === 'multiBall' && balls.length > 0) {
            const firstBall = balls[0];
            balls.push(createBall(firstBall.x, firstBall.y, -firstBall.dx, firstBall.dy));
            balls.push(createBall(firstBall.x, firstBall.y, firstBall.dx, -firstBall.dy));
        } else if (type === 'slowBall') {
            balls.forEach(ball => {
                ball.dx *= 0.6;
                ball.dy *= 0.6;
            });
            setTimeout(deactivatePowerUps, 8000);
        }
    }

    function deactivatePowerUps() {
        paddle.width = originalPaddleWidth;
        // Restore speed if it was slowed (relative to current speed)
        balls.forEach(ball => {
            const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
            const baseSpeed = Math.sqrt(16 + 16); // From initial 4, -4
            if (speed < baseSpeed) {
                ball.dx /= 0.6;
                ball.dy /= 0.6;
            }
        });
    }

    // --- COLLISION AND MOVEMENT ---

    function updateAndCollide() {
        // Move and collide balls
        for (let i = balls.length - 1; i >= 0; i--) {
            const ball = balls[i];
            
            // Wall collision (left/right)
            if (ball.x + ball.dx > canvas.width - ball.radius || ball.x + ball.dx < ball.radius) {
                ball.dx = -ball.dx;
            }

            // Wall collision (top)
            if (ball.y + ball.dy < ball.radius) {
                ball.dy = -ball.dy;
            } 
            // Paddle or bottom wall collision
            else if (ball.y + ball.dy > canvas.height - ball.radius) {
                if (ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
                    ball.dy = -ball.dy; // Bounce off paddle
                } else {
                    balls.splice(i, 1); // Remove ball
                }
            }

            // Brick collision
            for (let c = 0; c < brick.columnCount; c++) {
                for (let r = 0; r < brick.rowCount; r++) {
                    const b = bricks[c][r];
                    if (b.status === 1) {
                        if (ball.x > b.x && ball.x < b.x + brick.width && ball.y > b.y && ball.y < b.y + brick.height) {
                            ball.dy = -ball.dy;
                            b.status = 0;
                            score++;
                            spawnPowerUp(b.x + brick.width / 2, b.y + brick.height / 2);
                            if (score === totalBricks) {
                                alert('YOU WIN, CONGRATULATIONS!');
                                document.location.reload();
                            }
                        }
                    }
                }
            }

            ball.x += ball.dx;
            ball.y += ball.dy;
        }

        // Move and collide power-ups
        for (let i = powerUps.length - 1; i >= 0; i--) {
            const p = powerUps[i];
            p.y += p.dy;

            // Check for paddle collision
            if (p.x > paddle.x && p.x < paddle.x + paddle.width && p.y > canvas.height - paddle.height && p.y < canvas.height) {
                activatePowerUp(p.type);
                powerUps.splice(i, 1);
            }
            // Remove if off-screen
            else if (p.y > canvas.height) {
                powerUps.splice(i, 1);
            }
        }
    }

    // --- MAIN GAME LOOP ---

    function gameLoop() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        drawBricks();
        drawPaddle();
        drawBalls();
        drawPowerUps();
        drawScore();
        
        updateAndCollide();

        // Game Over
        if (balls.length === 0) {
            alert('GAME OVER');
            document.location.reload();
            return; // Stop the loop
        }

        requestAnimationFrame(gameLoop);
    }
    
    // --- EVENT LISTENERS AND INITIALIZATION ---

    document.addEventListener('mousemove', (e) => {
        const relativeX = e.clientX - canvas.offsetLeft;
        if (relativeX > 0 && relativeX < canvas.width) {
            paddle.x = relativeX - paddle.width / 2;
        }
    });

    // Increase ball speed over time
    setInterval(() => {
        balls.forEach(ball => {
            ball.dx *= 1.1;
            ball.dy *= 1.1;
        });
    }, 10000);

    // Start the game
    resetGame();
    gameLoop();
});