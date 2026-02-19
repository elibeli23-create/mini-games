// Navigation
function startGame(gameName) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    const gameScreen = document.getElementById(gameName + '-screen');
    if (gameScreen) {
        gameScreen.classList.add('active');
    }
    
    if (gameName === 'chess') {
        chessGame.init();
    } else if (gameName === 'spaceshooter') {
        spaceShooterGame.init();
    } else if (gameName === 'dinorun') {
        dinoRunGame.init();
    } else if (gameName === 'galaxyrun') {
        galaxyRunGame.init();
    } else if (gameName === 'crossyroad') {
        crossyRoadGame.init();
    } else if (gameName === 'colormemory') {
        colorMemoryGame.init();
    }
}

function backToMenu() {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById('menu-screen').classList.add('active');
    chessGame.stop();
    spaceShooterGame.stop();
    dinoRunGame.stop();
    galaxyRunGame.stop();
    crossyRoadGame.stop();
    colorMemoryGame.stop();
}

// ===== CHESS GAME =====
const chessGame = {
    board: [],
    selectedSquare: null,
    turn: 'white',
    focusedSquare: { row: 7, col: 0 },
    moveHistory: [],
    lastMove: null,
    
    PIECE_SYMBOLS: {
        white: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
        black: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
    },
    
    PIECE_VALUES: {
        p: 10,
        n: 30,
        b: 30,
        r: 50,
        q: 90,
        k: 900
    },

    init() {
        this.initGame();
        this.setupEventListeners();
    },

    setupEventListeners() {
        const resetBtn = document.getElementById('chess-reset-btn');
        if (resetBtn) {
            resetBtn.onclick = () => this.initGame();
        }
        document.addEventListener('keydown', (e) => this.handleKeydown(e));
    },

    createPiece(type, color) {
        return { type, color, hasMoved: false };
    },

    initGame() {
        this.board = Array(8).fill(null).map(() => Array(8).fill(null));
        this.moveHistory = [];
        this.lastMove = null;
        
        const backRow = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
        for (let i = 0; i < 8; i++) {
            this.board[0][i] = this.createPiece(backRow[i], 'black');
            this.board[1][i] = this.createPiece('p', 'black');
        }

        for (let i = 0; i < 8; i++) {
            this.board[7][i] = this.createPiece(backRow[i], 'white');
            this.board[6][i] = this.createPiece('p', 'white');
        }

        this.turn = 'white';
        this.selectedSquare = null;
        this.focusedSquare = { row: 7, col: 0 };
        this.renderBoard();
        this.updateStatus();
        this.updateHistory();
    },

    updateHistory() {
        const historyElement = document.getElementById('move-history');
        if (!historyElement) return;
        if (this.moveHistory.length === 0) {
            historyElement.textContent = "New game. White to move.";
            return;
        }
        const lastMoves = this.moveHistory.slice(-10).join(' | ');
        historyElement.textContent = `Moves: ${lastMoves}`;
    },

    renderBoard() {
        const boardElement = document.getElementById('chessboard');
        if (!boardElement) return;
        
        boardElement.innerHTML = '';
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.classList.add('square');
                square.classList.add((row + col) % 2 === 0 ? 'white' : 'black');
                square.dataset.row = row;
                square.dataset.col = col;
                
                if (this.lastMove && ((this.lastMove.fR === row && this.lastMove.fC === col) || (this.lastMove.tR === row && this.lastMove.tC === col))) {
                    square.classList.add('last-move');
                }

                const kingPos = this.findKing(this.turn);
                if (kingPos && kingPos.r === row && kingPos.c === col) {
                    if (this.isCheck(this.turn)) {
                        square.classList.add('in-check');
                    }
                }

                const piece = this.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.classList.add('piece');
                    pieceElement.classList.add(piece.color);
                    pieceElement.textContent = this.PIECE_SYMBOLS[piece.color][piece.type];
                    
                    if (this.lastMove && this.lastMove.tR === row && this.lastMove.tC === col) {
                        pieceElement.classList.add('landing');
                    }
                    
                    square.appendChild(pieceElement);
                }
                
                square.addEventListener('click', () => this.handleSquareClick(row, col));
                boardElement.appendChild(square);
            }
        }
    },

    updateStatus() {
        const statusElement = document.getElementById('chess-status');
        if (!statusElement) return;
        
        let status = `${this.turn.toUpperCase()}'s Turn`;
        statusElement.className = this.turn === 'white' ? 'white-turn' : 'black-turn';

        if (this.isCheck(this.turn)) {
            if (this.isCheckmate(this.turn)) {
                status = `CHECKMATE! ${this.turn === 'white' ? 'BLACK' : 'WHITE'} WINS!`;
                statusElement.style.background = '#ef5350';
                statusElement.style.color = 'white';
            } else {
                status = `CHECK! ${this.turn.toUpperCase()} IN DANGER`;
            }
        }
        statusElement.textContent = status;
    },

    handleSquareClick(row, col) {
        if (this.turn === 'black') return;
        const piece = this.board[row][col];

        if (this.selectedSquare) {
            if (this.selectedSquare.row === row && this.selectedSquare.col === col) {
                this.selectedSquare = null;
                this.renderBoard();
                return;
            }

            if (piece && piece.color === this.turn) {
                this.selectedSquare = { row, col };
                this.renderBoard();
                return;
            }

            if (this.isValidMove(this.selectedSquare.row, this.selectedSquare.col, row, col)) {
                const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
                const startPos = `${files[this.selectedSquare.col]}${8 - this.selectedSquare.row}`;
                const endPos = `${files[col]}${8 - row}`;
                this.moveHistory.push(`${startPos}-${endPos}`);

                this.movePiece(this.selectedSquare.row, this.selectedSquare.col, row, col);
                this.selectedSquare = null;
                this.turn = 'black';
                this.renderBoard();
                this.updateStatus();
                this.updateHistory();

                if (!this.isCheckmate('black')) {
                    setTimeout(() => this.makeAIMove(), 600);
                }
            }
        } else {
            if (piece && piece.color === this.turn) {
                this.selectedSquare = { row, col };
                this.renderBoard();
            }
        }
    },

    isValidMove(fR, fC, tR, tC, ignoreCheck = false) {
        const p = this.board[fR][fC];
        const target = this.board[tR][tC];

        if (!p) return false;
        if (target && target.color === p.color) return false;

        const dr = tR - fR;
        const dc = tC - fC;
        const absDr = Math.abs(dr);
        const absDc = Math.abs(dc);

        let movePossible = false;

        switch (p.type) {
            case 'p':
                const dir = p.color === 'white' ? -1 : 1;
                const start = p.color === 'white' ? 6 : 1;
                if (dc === 0) {
                    if (dr === dir && !target) movePossible = true;
                    else if (fR === start && dr === 2 * dir && !target && !this.board[fR + dir][fC]) movePossible = true;
                } else if (absDc === 1 && dr === dir && target && target.color !== p.color) {
                    movePossible = true;
                }
                break;
            case 'r':
                if ((dr === 0 || dc === 0) && this.isPathClear(fR, fC, tR, tC)) movePossible = true;
                break;
            case 'n':
                if ((absDr === 2 && absDc === 1) || (absDr === 1 && absDc === 2)) movePossible = true;
                break;
            case 'b':
                if (absDr === absDc && this.isPathClear(fR, fC, tR, tC)) movePossible = true;
                break;
            case 'q':
                if ((dr === 0 || dc === 0 || absDr === absDc) && this.isPathClear(fR, fC, tR, tC)) movePossible = true;
                break;
            case 'k':
                if (absDr <= 1 && absDc <= 1) movePossible = true;
                break;
        }

        if (!movePossible) return false;
        if (ignoreCheck) return true;

        const originalTarget = this.board[tR][tC];
        this.board[tR][tC] = this.board[fR][fC];
        this.board[fR][fC] = null;
        const inCheck = this.isCheck(p.color);
        this.board[fR][fC] = this.board[tR][tC];
        this.board[tR][tC] = originalTarget;

        return !inCheck;
    },

    isPathClear(fR, fC, tR, tC) {
        const dr = Math.sign(tR - fR);
        const dc = Math.sign(tC - fC);
        let r = fR + dr;
        let c = fC + dc;
        while (r !== tR || c !== tC) {
            if (this.board[r][c]) return false;
            r += dr;
            c += dc;
        }
        return true;
    },

    movePiece(fR, fC, tR, tC) {
        const p = this.board[fR][fC];
        this.lastMove = { fR, fC, tR, tC };
        this.board[tR][tC] = p;
        this.board[fR][fC] = null;
        p.hasMoved = true;

        if (p.type === 'p' && (tR === 0 || tR === 7)) {
            p.type = 'q';
        }
    },

    findKing(color) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p && p.type === 'k' && p.color === color) return { r, c };
            }
        }
        return null;
    },

    isCheck(color) {
        const kingPos = this.findKing(color);
        if (!kingPos) return false;
        const enemyColor = color === 'white' ? 'black' : 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p && p.color === enemyColor) {
                    if (this.isValidMove(r, c, kingPos.r, kingPos.c, true)) return true;
                }
            }
        }
        return false;
    },

    isCheckmate(color) {
        if (!this.isCheck(color)) return false;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = this.board[r][c];
                if (p && p.color === color) {
                    for (let tr = 0; tr < 8; tr++) {
                        for (let tc = 0; tc < 8; tc++) {
                            if (this.isValidMove(r, c, tr, tc)) return false;
                        }
                    }
                }
            }
        }
        return true;
    },

    makeAIMove() {
        if (this.turn !== 'black') return;

        const possibleMoves = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.board[r][c];
                if (piece && piece.color === 'black') {
                    for (let tr = 0; tr < 8; tr++) {
                        for (let tc = 0; tc < 8; tc++) {
                            if (this.isValidMove(r, c, tr, tc)) {
                                possibleMoves.push({ 
                                    fR: r, fC: c, tR: tr, tC: tc, 
                                    score: this.evaluateMove(r, c, tr, tc) 
                                });
                            }
                        }
                    }
                }
            }
        }

        if (possibleMoves.length === 0) return;

        possibleMoves.sort((a, b) => b.score - a.score);
        const bestScore = possibleMoves[0].score;
        const bestMoves = possibleMoves.filter(m => m.score === bestScore);
        const move = bestMoves[Math.floor(Math.random() * bestMoves.length)];

        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const startPos = `${files[move.fC]}${8 - move.fR}`;
        const endPos = `${files[move.tC]}${8 - move.tR}`;
        this.moveHistory.push(`${startPos}-${endPos}`);

        this.movePiece(move.fR, move.fC, move.tR, move.tC);
        this.turn = 'white';
        this.renderBoard();
        this.updateStatus();
        this.updateHistory();
    },

    evaluateMove(fR, fC, tR, tC) {
        let score = 0;
        const piece = this.board[fR][fC];
        const targetPiece = this.board[tR][tC];

        if (targetPiece) {
            score += this.PIECE_VALUES[targetPiece.type] * 10;
        }

        const distToCenter = Math.abs(3.5 - tR) + Math.abs(3.5 - tC);
        score += (7 - distToCenter); 

        if (piece.type === 'p') {
            score += (piece.color === 'black' ? tR : (7 - tR)) * 2;
        }

        const originalTarget = this.board[tR][tC];
        this.board[tR][tC] = this.board[fR][fC];
        this.board[fR][fC] = null;
        
        if (this.isCheckmate('white')) score += 300;
        else if (this.isCheck('white')) score += 5;

        const enemyColor = 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const enemy = this.board[r][c];
                if (enemy && enemy.color === enemyColor) {
                    if (this.isValidMove(r, c, tR, tC, true)) {
                        score -= this.PIECE_VALUES[piece.type] * 5;
                    }
                }
            }
        }

        this.board[fR][fC] = this.board[tR][tC];
        this.board[tR][tC] = originalTarget;

        return score;
    },

    handleKeydown(e) {
        switch (e.key) {
            case 'ArrowUp':
                if (this.focusedSquare.row > 0) this.focusedSquare.row--;
                e.preventDefault();
                break;
            case 'ArrowDown':
                if (this.focusedSquare.row < 7) this.focusedSquare.row++;
                e.preventDefault();
                break;
            case 'ArrowLeft':
                if (this.focusedSquare.col > 0) this.focusedSquare.col--;
                e.preventDefault();
                break;
            case 'ArrowRight':
                if (this.focusedSquare.col < 7) this.focusedSquare.col++;
                e.preventDefault();
                break;
        }
    },

    stop() {
        this.selectedSquare = null;
    }
};

// ===== SPACE SHOOTER GAME =====
const spaceShooterGame = {
    canvas: null,
    ctx: null,
    gameState: 'MENU',
    score: 0,
    currentSessionCoins: 0,
    level: 1,
    lives: 5,
    totalCoins: 0,
    fireRateLevel: 1,
    unlockedStriker: false,
    unlockedDouble: false,
    selectedShip: 'classic',
    highestLevel: 1,
    frameCount: 0,
    
    keys: {},
    player: null,
    lasers: [],
    enemies: [],
    drops: [],
    stars: [],
    particles: [],
    shake: 0,
    enemiesToSpawn: 0,
    powerUpsSpawnedThisLevel: 0,

    PIECE_VALUES: {
        p: 10, n: 30, b: 30, r: 50, q: 90, k: 900
    },

    init() {
        this.canvas = document.getElementById('ssGameCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 800;
        this.canvas.height = 600;
        
        this.loadData();
        this.initStars();
        this.updateUI();
        this.setupEventListeners();
        this.gameState = 'MENU';
    },

    loadData() {
        this.totalCoins = parseInt(localStorage.getItem('ss_totalCoins')) || 0;
        this.unlockedStriker = localStorage.getItem('ss_striker') === 'true';
        this.unlockedDouble = localStorage.getItem('ss_double') === 'true';
        this.fireRateLevel = parseInt(localStorage.getItem('ss_fireRate')) || 1;
        this.highestLevel = parseInt(localStorage.getItem('ss_highestLevel')) || 1;
        this.selectedShip = localStorage.getItem('ss_selectedShip') || 'classic';
    },

    saveData() {
        localStorage.setItem('ss_totalCoins', this.totalCoins);
        localStorage.setItem('ss_striker', this.unlockedStriker);
        localStorage.setItem('ss_double', this.unlockedDouble);
        localStorage.setItem('ss_fireRate', this.fireRateLevel);
        localStorage.setItem('ss_highestLevel', this.highestLevel);
        localStorage.setItem('ss_selectedShip', this.selectedShip);
    },

    initStars() {
        this.stars = [];
        for (let i = 0; i < 150; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2,
                speed: Math.random() * 2 + 0.5,
                opacity: Math.random() * 0.5 + 0.3,
                reset: function() {
                    this.x = Math.random() * 800;
                    this.y = -10;
                    this.size = Math.random() * 2;
                    this.speed = Math.random() * 2 + 0.5;
                    this.opacity = Math.random() * 0.5 + 0.3;
                }
            });
        }
    },

    setupEventListeners() {
        document.getElementById('ss-start-btn').onclick = () => this.startGame();
        document.getElementById('ss-shop-btn').onclick = () => this.openShop();
        document.getElementById('ss-close-shop').onclick = () => this.closeShop();
        document.getElementById('ss-restart-btn').onclick = () => this.startGame();
        document.getElementById('ss-menu-btn-corner').onclick = () => this.openMenu();
        
        document.getElementById('ss-upgrade-fire-rate').onclick = () => this.upgradeFire();
        document.getElementById('ss-buy-striker').onclick = () => this.buyStriker();
        document.getElementById('ss-buy-double').onclick = () => this.buyDouble();
        
        document.querySelectorAll('.ss-ship-opt').forEach(btn => {
            btn.onclick = () => this.selectShip(btn.dataset.ship);
        });
        
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (e.key === ' ') e.preventDefault();
        });
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    },

    updateUI() {
        document.getElementById('ss-score').textContent = `Score: ${this.score}`;
        document.getElementById('ss-level').textContent = `Lvl: ${this.level}`;
        document.getElementById('ss-ships-left').textContent = `Ships: ${this.enemiesToSpawn + this.enemies.length}`;
        document.getElementById('ss-lives').textContent = `Lives: ${this.lives}`;
        document.getElementById('ss-coins-display').textContent = `Coins: ${this.currentSessionCoins}`;
        document.getElementById('ss-shop-coins').textContent = this.totalCoins;
        document.getElementById('ss-home-level-display').textContent = `Highest Level: ${this.highestLevel}`;
        
        document.getElementById('ss-fire-rate-lvl').textContent = this.fireRateLevel;
        document.getElementById('ss-double-unlocked').textContent = this.unlockedDouble ? 'Yes' : 'No';
        
        const strikerBtn = document.getElementById('ss-buy-striker');
        strikerBtn.textContent = this.unlockedStriker ? 'UNLOCKED' : 'Striker (500 Coins)';
        if (this.unlockedStriker) strikerBtn.classList.add('unlocked');
    },

    startGame() {
        this.score = 0;
        this.currentSessionCoins = 0;
        this.level = 1;
        this.lives = 5;
        this.frameCount = 0;
        this.lasers = [];
        this.enemies = [];
        this.drops = [];
        this.particles = [];
        this.enemiesToSpawn = 10;
        this.powerUpsSpawnedThisLevel = 0;
        
        this.player = {
            type: this.selectedShip,
            width: 40,
            height: 40,
            x: this.canvas.width / 2 - 20,
            y: this.canvas.height - 70,
            speed: this.selectedShip === 'striker' ? 7 : 5,
            powerLevel: 1,
            shootDelay: 300 - (this.fireRateLevel * 30),
            lastShot: 0,
            color: '#FFB6E1'
        };
        
        document.getElementById('ss-menu').classList.add('ss-hidden');
        document.getElementById('ss-shop').classList.add('ss-hidden');
        document.getElementById('ss-game-over').classList.add('ss-hidden');
        
        this.gameState = 'PLAYING';
        this.updateUI();
        this.gameLoop();
    },

    openShop() {
        this.gameState = 'SHOP';
        document.getElementById('ss-menu').classList.add('ss-hidden');
        document.getElementById('ss-shop').classList.remove('ss-hidden');
        this.updateUI();
    },

    closeShop() {
        this.gameState = 'MENU';
        document.getElementById('ss-shop').classList.add('ss-hidden');
        document.getElementById('ss-menu').classList.remove('ss-hidden');
    },

    openMenu() {
        this.gameState = 'MENU';
        document.getElementById('ss-menu').classList.remove('ss-hidden');
        document.getElementById('ss-shop').classList.add('ss-hidden');
        document.getElementById('ss-game-over').classList.add('ss-hidden');
    },

    upgradeFire() {
        const cost = 50 * this.fireRateLevel;
        if (this.totalCoins >= cost && this.fireRateLevel < 5) {
            this.totalCoins -= cost;
            this.fireRateLevel++;
            this.saveData();
            this.updateUI();
        }
    },

    buyStriker() {
        if (!this.unlockedStriker) {
            if (this.totalCoins >= 500) {
                this.totalCoins -= 500;
                this.unlockedStriker = true;
                this.saveData();
                this.updateUI();
            }
        } else {
            this.selectedShip = 'striker';
            this.saveData();
            this.updateUI();
        }
    },

    buyDouble() {
        if (!this.unlockedDouble && this.totalCoins >= 200) {
            this.totalCoins -= 200;
            this.unlockedDouble = true;
            this.saveData();
            this.updateUI();
        }
    },

    selectShip(ship) {
        if (ship === 'classic' || (ship === 'striker' && this.unlockedStriker)) {
            this.selectedShip = ship;
            this.saveData();
            this.updateUI();
        }
    },

    drawPlayer() {
        const p = this.player;
        
        if (this.gameState === 'PLAYING') {
            // Enhanced thruster particles
            for (let i = 0; i < 3; i++) {
                const thrusterX = p.x + p.width / 2 + (Math.random() - 0.5) * 15;
                const thrusterY = p.y + p.height;
                const colors = ['#ff4500', '#ff6a00', '#ff8c00', '#ffa500', '#ffff00'];
                this.particles.push({
                    x: thrusterX, y: thrusterY, 
                    color: colors[Math.floor(Math.random() * colors.length)],
                    speedX: (Math.random() - 0.5) * 3, 
                    speedY: Math.random() * 2 + 2, 
                    size: Math.random() * 3 + 2,
                    life: 1.0, 
                    decay: Math.random() * 0.03 + 0.02
                });
            }
        }

        // Draw shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width / 2, p.y + 5);
        this.ctx.lineTo(p.x + p.width + 5, p.y + p.height + 5);
        this.ctx.lineTo(p.x - 5, p.y + p.height + 5);
        this.ctx.closePath();
        this.ctx.fill();

        // Enhanced wing design with gradients
        const wingGradient = this.ctx.createLinearGradient(p.x - 20, p.y + 15, p.x, p.y + 35);
        wingGradient.addColorStop(0, '#FF96D2');
        wingGradient.addColorStop(0.5, '#E8A9D0');
        wingGradient.addColorStop(1, '#D98CC0');
        this.ctx.fillStyle = wingGradient;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#FFB6E1';
        
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y + 15);
        this.ctx.lineTo(p.x - 20, p.y + 35);
        this.ctx.lineTo(p.x, p.y + 35);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width, p.y + 15);
        this.ctx.lineTo(p.x + p.width + 20, p.y + 35);
        this.ctx.lineTo(p.x + p.width, p.y + 35);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Wing highlights
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(p.x - 2, p.y + 18);
        this.ctx.lineTo(p.x - 12, p.y + 30);
        this.ctx.lineTo(p.x - 2, p.y + 28);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width + 2, p.y + 18);
        this.ctx.lineTo(p.x + p.width + 12, p.y + 30);
        this.ctx.lineTo(p.x + p.width + 2, p.y + 28);
        this.ctx.fill();

        // Main body with enhanced gradient
        const bodyGradient = this.ctx.createLinearGradient(p.x, p.y, p.x + p.width / 2, p.y + p.height);
        bodyGradient.addColorStop(0, '#FFD6F0');
        bodyGradient.addColorStop(0.3, p.color);
        bodyGradient.addColorStop(0.7, '#FF96D2');
        bodyGradient.addColorStop(1, '#D98CC0');
        this.ctx.fillStyle = bodyGradient;
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = p.color;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + p.width / 2, p.y);
        this.ctx.lineTo(p.x + p.width, p.y + p.height);
        this.ctx.lineTo(p.x, p.y + p.height);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Body outline
        this.ctx.strokeStyle = '#FF96D2';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;

        // Enhanced cockpit with multi-layer glow
        const outerGlow = this.ctx.createRadialGradient(p.x + p.width / 2, p.y + 25, 0, p.x + p.width / 2, p.y + 25, 12);
        outerGlow.addColorStop(0, 'rgba(0, 255, 255, 0.8)');
        outerGlow.addColorStop(0.5, 'rgba(0, 210, 255, 0.4)');
        outerGlow.addColorStop(1, 'rgba(0, 210, 255, 0)');
        this.ctx.fillStyle = outerGlow;
        this.ctx.beginPath();
        this.ctx.arc(p.x + p.width / 2, p.y + 25, 12, 0, Math.PI * 2);
        this.ctx.fill();
        
        const gradient = this.ctx.createRadialGradient(p.x + p.width / 2, p.y + 23, 0, p.x + p.width / 2, p.y + 25, 8);
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(0.6, '#00f0ff');
        gradient.addColorStop(1, '#00d2ff');
        this.ctx.fillStyle = gradient;
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#00d2ff';
        this.ctx.beginPath();
        this.ctx.arc(p.x + p.width / 2, p.y + 25, 8, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Cockpit highlight
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.beginPath();
        this.ctx.arc(p.x + p.width / 2 - 2, p.y + 23, 3, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.shadowBlur = 0;
    },

    updatePlayer() {
        const p = this.player;
        if (this.keys['ArrowLeft'] || this.keys['a']) p.x -= p.speed;
        if (this.keys['ArrowRight'] || this.keys['d']) p.x += p.speed;
        if (this.keys['ArrowUp'] || this.keys['w']) p.y -= p.speed;
        if (this.keys['ArrowDown'] || this.keys['s']) p.y += p.speed;

        if (p.x < 10) p.x = 10;
        if (p.x > this.canvas.width - p.width - 10) p.x = this.canvas.width - p.width - 10;
        if (p.y < 0) p.y = 0;
        if (p.y > this.canvas.height - p.height) p.y = this.canvas.height - p.height;

        if (this.keys[' '] && Date.now() - p.lastShot > p.shootDelay) {
            this.lasers.push({x: p.x - 5, y: p.y + 20, width: 4 + (p.powerLevel - 1) * 2, height: 15, speed: 7, power: p.powerLevel});
            this.lasers.push({x: p.x + p.width + 1, y: p.y + 20, width: 4 + (p.powerLevel - 1) * 2, height: 15, speed: 7, power: p.powerLevel});
            if (this.unlockedDouble) {
                this.lasers.push({x: p.x + p.width / 2 - (2 + (p.powerLevel - 1)), y: p.y - 10, width: 4 + (p.powerLevel - 1) * 2, height: 15, speed: 7, power: p.powerLevel});
            }
            p.lastShot = Date.now();
        }
    },

    gameLoop() {
        if (this.gameState !== 'PLAYING') return;

        this.ctx.save();
        if (this.shake > 0) {
            this.ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
            this.shake *= 0.9;
        }

        // Whirlpool gradient background
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const time = Date.now() / 1000;
        const gradient1 = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.sqrt(centerX * centerX + centerY * centerY));
        gradient1.addColorStop(0, `hsl(${(time * 20) % 360}, 100%, 50%)`);
        gradient1.addColorStop(0.5, `hsl(${(time * 20 + 120) % 360}, 100%, 40%)`);
        gradient1.addColorStop(1, `hsl(${(time * 20 + 240) % 360}, 100%, 20%)`);
        this.ctx.fillStyle = gradient1;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.stars.forEach(star => {
            star.y += star.speed;
            if (star.y > this.canvas.height) star.reset();
            this.ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        });

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.speedX;
            p.y += p.speedY;
            p.life -= p.decay;
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.globalAlpha = 1.0;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        this.updatePlayer();
        this.drawPlayer();

        const maxEnemiesOnScreen = 5 + Math.floor(this.level / 5);
        if (this.enemiesToSpawn > 0 && this.enemies.length < maxEnemiesOnScreen && Math.random() < 0.05) {
            this.enemies.push({
                width: 40, height: 30, x: Math.random() * (this.canvas.width - 40), y: -30,
                speed: 1 + (this.level * 0.1), health: Math.ceil(this.level / 5), hitFrames: 0
            });
            this.enemiesToSpawn--;
            this.updateUI();
        }

        for (let i = this.lasers.length - 1; i >= 0; i--) {
            const laser = this.lasers[i];
            laser.y -= laser.speed;
            
            // Enhanced laser trail
            const laserGradient = this.ctx.createLinearGradient(laser.x + laser.width / 2, laser.y + laser.height, laser.x + laser.width / 2, laser.y);
            laserGradient.addColorStop(0, 'rgba(0, 255, 255, 0.3)');
            laserGradient.addColorStop(0.5, '#00FFFF');
            laserGradient.addColorStop(1, '#FFFFFF');
            this.ctx.fillStyle = laserGradient;
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#00FFFF';
            this.ctx.fillRect(laser.x, laser.y, laser.width, laser.height);
            
            // Laser core glow
            const coreGradient = this.ctx.createRadialGradient(laser.x + laser.width / 2, laser.y + laser.height / 2, 0, laser.x + laser.width / 2, laser.y + laser.height / 2, laser.width);
            coreGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
            coreGradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.5)');
            coreGradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
            this.ctx.fillStyle = coreGradient;
            this.ctx.fillRect(laser.x - laser.width, laser.y, laser.width * 3, laser.height);
            
            // Add sparkle particles behind laser
            if (this.frameCount % 2 === 0) {
                this.particles.push({
                    x: laser.x + laser.width / 2 + (Math.random() - 0.5) * 4,
                    y: laser.y + laser.height,
                    color: Math.random() > 0.5 ? '#00FFFF' : '#FFFFFF',
                    speedX: (Math.random() - 0.5) * 2,
                    speedY: Math.random() * 2,
                    size: Math.random() * 2 + 1,
                    life: 0.8,
                    decay: 0.04
                });
            }
            
            this.ctx.shadowBlur = 0;
            if (laser.y < -laser.height) this.lasers.splice(i, 1);
        }

        for (let eIndex = this.enemies.length - 1; eIndex >= 0; eIndex--) {
            const enemy = this.enemies[eIndex];
            enemy.y += enemy.speed;
            
            this.ctx.save();
            this.ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            const hover = Math.sin(Date.now() * 0.005) * 5;
            const rotate = (Date.now() * 0.001) % (Math.PI * 2);
            this.ctx.rotate(rotate);
            
            // Enemy body with gradient
            const enemyGradient = this.ctx.createRadialGradient(0, hover, 0, 0, hover, enemy.width / 2);
            enemyGradient.addColorStop(0, '#8B1874');
            enemyGradient.addColorStop(0.5, '#c71585');
            enemyGradient.addColorStop(1, '#4a0a3d');
            this.ctx.fillStyle = enemyGradient;
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#c71585';
            this.ctx.beginPath();
            this.ctx.ellipse(0, hover, enemy.width / 2, enemy.height / 2, 0, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Enemy spikes/details
            this.ctx.fillStyle = '#4a0a3d';
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 * i) / 6;
                const spikeX = Math.cos(angle) * (enemy.width / 2 - 5);
                const spikeY = Math.sin(angle) * (enemy.height / 2 - 5) + hover;
                this.ctx.beginPath();
                this.ctx.arc(spikeX, spikeY, 4, 0, Math.PI * 2);
                this.ctx.fill();
            }
            
            // Enemy core with pulsing effect
            const pulse = Math.sin(Date.now() * 0.01) * 2 + 10;
            const coreGradient = this.ctx.createRadialGradient(0, hover, 0, 0, hover, pulse);
            coreGradient.addColorStop(0, '#ff1493');
            coreGradient.addColorStop(0.5, '#c71585');
            coreGradient.addColorStop(1, 'rgba(199, 21, 133, 0)');
            this.ctx.fillStyle = coreGradient;
            this.ctx.beginPath();
            this.ctx.arc(0, hover, pulse, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Hit flash effect
            if (enemy.hitFrames > 0) {
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                this.ctx.beginPath();
                this.ctx.ellipse(0, hover, enemy.width / 2, enemy.height / 2, 0, 0, Math.PI * 2);
                this.ctx.fill();
                enemy.hitFrames--;
            }
            
            this.ctx.restore();

            for (let lIndex = this.lasers.length - 1; lIndex >= 0; lIndex--) {
                const laser = this.lasers[lIndex];
                if (laser.x < enemy.x + enemy.width && laser.x + laser.width > enemy.x &&
                    laser.y < enemy.y + enemy.height && laser.y + laser.height > enemy.y) {
                    enemy.health -= laser.power;
                    enemy.hitFrames = 3;
                    this.lasers.splice(lIndex, 1);
                    if (enemy.health <= 0) {
                        this.shake = 5;
                        
                        // Create disintegration effect
                        const particleCount = 15;
                        const centerX = enemy.x + enemy.width / 2;
                        const centerY = enemy.y + enemy.height / 2;
                        for (let i = 0; i < particleCount; i++) {
                            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
                            const speed = 3 + Math.random() * 3;
                            this.particles.push({
                                x: centerX,
                                y: centerY,
                                color: '#c71585',
                                speedX: Math.cos(angle) * speed,
                                speedY: Math.sin(angle) * speed,
                                size: Math.random() * 3 + 2,
                                life: 1.0,
                                decay: 0.02 + Math.random() * 0.02
                            });
                        }
                        
                        this.enemies.splice(eIndex, 1);
                        this.score += 10 * this.level;
                        
                        const rand = Math.random();
                        if (rand < 0.05 && this.powerUpsSpawnedThisLevel < 2) {
                            this.drops.push({x: enemy.x, y: enemy.y, type: 'POWERUP', width: 20, height: 20, speed: 2, rotation: 0});
                            this.powerUpsSpawnedThisLevel++;
                        } else {
                            this.drops.push({x: enemy.x, y: enemy.y, type: 'COIN', width: 20, height: 20, speed: 2, rotation: 0});
                        }
                        this.updateUI();
                        break;
                    }
                }
            }

            if (this.enemies[eIndex]) {
                if (enemy.x < this.player.x + this.player.width && enemy.x + enemy.width > this.player.x &&
                    enemy.y < this.player.y + this.player.height && enemy.y + enemy.height > this.player.y) {
                    this.shake = 20;
                    this.enemies.splice(eIndex, 1);
                    this.lives--;
                    this.updateUI();
                    if (this.lives <= 0) {
                        this.endGame();
                    }
                } else if (enemy.y > this.canvas.height) {
                    this.enemies.splice(eIndex, 1);
                }
            }
        }

        for (let dIndex = this.drops.length - 1; dIndex >= 0; dIndex--) {
            const drop = this.drops[dIndex];
            drop.y += drop.speed;
            drop.rotation += 0.05;

            this.ctx.save();
            this.ctx.translate(drop.x + 10, drop.y + 10);
            this.ctx.rotate(drop.rotation);

            if (drop.type === 'COIN') {
                // Enhanced coin with gradient and glow
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = '#ffdf00';
                
                // Outer glow
                const outerGlow = this.ctx.createRadialGradient(0, 0, 5, 0, 0, 15);
                outerGlow.addColorStop(0, 'rgba(255, 223, 0, 0.8)');
                outerGlow.addColorStop(0.5, 'rgba(255, 223, 0, 0.4)');
                outerGlow.addColorStop(1, 'rgba(255, 223, 0, 0)');
                this.ctx.fillStyle = outerGlow;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, 15, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Coin body with metallic gradient
                const coinGradient = this.ctx.createRadialGradient(-3, -3, 0, 0, 0, 10);
                coinGradient.addColorStop(0, '#fff4b3');
                coinGradient.addColorStop(0.3, '#ffdf00');
                coinGradient.addColorStop(0.7, '#ffc800');
                coinGradient.addColorStop(1, '#cc9a00');
                this.ctx.fillStyle = coinGradient;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, 10, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Coin edge/rim
                this.ctx.strokeStyle = '#cc9a00';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
                
                // Inner circle detail
                this.ctx.strokeStyle = '#ffeb99';
                this.ctx.lineWidth = 1;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, 7, 0, Math.PI * 2);
                this.ctx.stroke();
                
                // Shine/highlight
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                this.ctx.beginPath();
                this.ctx.arc(-3, -3, 3, 0, Math.PI * 2);
                this.ctx.fill();
            } else if (drop.type === 'POWERUP') {
                // Enhanced power-up with pulsing effect
                const pulse = Math.sin(Date.now() * 0.01) * 2;
                this.ctx.shadowBlur = 20 + pulse;
                this.ctx.shadowColor = '#00FFFF';
                
                // Outer glow
                const outerGlow = this.ctx.createRadialGradient(0, 0, 5, 0, 0, 15 + pulse);
                outerGlow.addColorStop(0, 'rgba(0, 255, 255, 0.9)');
                outerGlow.addColorStop(0.5, 'rgba(0, 255, 255, 0.5)');
                outerGlow.addColorStop(1, 'rgba(0, 255, 255, 0)');
                this.ctx.fillStyle = outerGlow;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, 15 + pulse, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Power-up core
                const powerGradient = this.ctx.createRadialGradient(-2, -2, 0, 0, 0, 10);
                powerGradient.addColorStop(0, '#ffffff');
                powerGradient.addColorStop(0.4, '#00FFFF');
                powerGradient.addColorStop(1, '#0088ff');
                this.ctx.fillStyle = powerGradient;
                this.ctx.beginPath();
                this.ctx.arc(0, 0, 10, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Power symbol (plus sign)
                this.ctx.strokeStyle = '#ffffff';
                this.ctx.lineWidth = 2.5;
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = '#ffffff';
                this.ctx.beginPath();
                this.ctx.moveTo(-5, 0);
                this.ctx.lineTo(5, 0);
                this.ctx.moveTo(0, -5);
                this.ctx.lineTo(0, 5);
                this.ctx.stroke();
            }
            this.ctx.restore();

            if (this.player.x < drop.x + drop.width && this.player.x + this.player.width > drop.x &&
                this.player.y < drop.y + drop.height && this.player.y + this.player.height > drop.y) {
                if (drop.type === 'POWERUP') {
                    this.player.powerLevel++;
                } else {
                    this.currentSessionCoins += 5;
                    this.totalCoins += 5;
                    this.saveData();
                }
                this.drops.splice(dIndex, 1);
                this.updateUI();
            } else if (drop.y > this.canvas.height) {
                this.drops.splice(dIndex, 1);
            }
        }

        if (this.enemies.length === 0 && this.enemiesToSpawn === 0) {
            this.nextLevel();
        }

        this.frameCount++;
        this.ctx.restore();
        requestAnimationFrame(() => this.gameLoop());
    },

    nextLevel() {
        this.level++;
        if (this.level > this.highestLevel) {
            this.highestLevel = this.level;
            this.saveData();
        }
        if (this.level > 50) this.level = 50;
        
        this.gameState = 'LEVEL_UP';
        document.getElementById('ss-level-up').classList.remove('ss-hidden');
        setTimeout(() => {
            this.gameState = 'PLAYING';
            document.getElementById('ss-level-up').classList.add('ss-hidden');
            this.enemiesToSpawn = (this.level * 5) + 5;
            this.powerUpsSpawnedThisLevel = 0;
            this.updateUI();
            this.gameLoop();
        }, 2000);
    },

    endGame() {
        this.gameState = 'GAME_OVER';
        document.getElementById('ss-final-score').textContent = `Final Score: ${this.score}`;
        document.getElementById('ss-game-over').classList.remove('ss-hidden');
    },

    stop() {
        this.gameState = 'MENU';
    }
};

// ===== DINO RUN GAME =====
const dinoRunGame = {
    canvas: null,
    ctx: null,
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 400,
    GRAVITY: 0.6,
    GROUND_Y: 350,
    INITIAL_GAME_SPEED: 5,
    SPEED_INCREMENT: 0.002,
    COLOR_LIGHT: "#535353",
    COLOR_DARK: "#e8eaed",
    
    gameSpeed: 5,
    score: 0,
    highScore: 0,
    isGameOver: false,
    frameCount: 0,
    isNight: false,
    lastNightToggleScore: 0,
    isActive: false,
    gameLoopId: null,
    
    dino: null,
    obstacles: [],
    keys: {},
    keyDownHandler: null,
    keyUpHandler: null,

    init() {
        this.canvas = document.getElementById('drGameCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = this.CANVAS_WIDTH;
        this.canvas.height = this.CANVAS_HEIGHT;
        
        this.highScore = parseInt(localStorage.getItem('dinoHighScore')) || 0;
        document.getElementById('dr-high-score').innerText = this.highScore.toString().padStart(5, '0');
        
        this.isActive = true;
        this.setupControls();
        this.resetGame();
    },

    setupControls() {
        const self = this;
        
        // Remove old handlers if they exist
        if (this.keyDownHandler) {
            document.removeEventListener('keydown', this.keyDownHandler);
        }
        if (this.keyUpHandler) {
            document.removeEventListener('keyup', this.keyUpHandler);
        }
        
        this.keyDownHandler = (e) => {
            if (!self.isActive) return;
            self.keys[e.code] = true;
            if (self.isGameOver && e.code === 'Space') {
                e.preventDefault();
                self.resetGame();
            }
        };
        
        this.keyUpHandler = (e) => {
            if (!self.isActive) return;
            self.keys[e.code] = false;
        };
        
        document.addEventListener('keydown', this.keyDownHandler);
        document.addEventListener('keyup', this.keyUpHandler);
    },

    resetGame() {
        this.score = 0;
        this.gameSpeed = this.INITIAL_GAME_SPEED;
        this.isGameOver = false;
        this.obstacles = [];
        this.frameCount = 0;
        this.isNight = false;
        this.lastNightToggleScore = 0;
        this.keys = {};
        document.getElementById('dr-game-over-message').style.display = 'none';
        
        this.dino = {
            width: 44,
            height: 60,
            x: 50,
            y: this.GROUND_Y - 60,
            dy: 0,
            jumpForce: 13,
            isJumping: false,
            isDucking: false,
            originalHeight: 60,
            duckHeight: 30
        };
        
        this.animate();
    },

    spawnObstacle() {
        const minInterval = 60;
        const interval = Math.max(minInterval, Math.floor(120 / (this.gameSpeed / 5)));
        
        if (this.frameCount % interval === 0 && Math.random() < 0.8) {
            if (this.obstacles.length === 0 || (this.CANVAS_WIDTH - this.obstacles[this.obstacles.length - 1].x) > 200) {
                const type = Math.random() < 0.7 ? 'cactus' : 'bird';
                let obs;
                
                if (type === 'cactus') {
                    const count = Math.floor(Math.random() * 3) + 1;
                    const height = 40 + Math.random() * 40;
                    obs = {
                        type: 'cactus',
                        count: count,
                        width: (15 + Math.random() * 10) * count,
                        height: height,
                        x: this.CANVAS_WIDTH,
                        y: this.GROUND_Y - height
                    };
                } else {
                    const birdY = [this.GROUND_Y - 35, this.GROUND_Y - 70, this.GROUND_Y - 100];
                    obs = {
                        type: 'bird',
                        width: 40,
                        height: 30,
                        x: this.CANVAS_WIDTH,
                        y: birdY[Math.floor(Math.random() * birdY.length)]
                    };
                }
                this.obstacles.push(obs);
            }
        }
    },

    handleCollisions() {
        for (let obs of this.obstacles) {
            const padding = 5;
            if (
                this.dino.x + padding < obs.x + obs.width - padding &&
                this.dino.x + this.dino.width - padding > obs.x + padding &&
                this.dino.y + padding < obs.y + obs.height - padding &&
                this.dino.y + this.dino.height - padding > obs.y + padding
            ) {
                this.isGameOver = true;
                document.getElementById('dr-game-over-message').style.display = 'block';
            }
        }
    },

    updateScore() {
        this.score++;
        let currentScorePoints = Math.floor(this.score / 5);
        document.getElementById('dr-score').innerText = currentScorePoints.toString().padStart(5, '0');
        
        if (currentScorePoints > this.highScore) {
            this.highScore = currentScorePoints;
            document.getElementById('dr-high-score').innerText = this.highScore.toString().padStart(5, '0');
            localStorage.setItem('dinoHighScore', this.highScore);
        }
        
        this.gameSpeed += this.SPEED_INCREMENT;
    },

    updateDino() {
        const d = this.dino;
        
        if ((this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW']) && !d.isJumping && !d.isDucking) {
            d.dy = -d.jumpForce;
            d.isJumping = true;
        }

        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            if (d.isJumping) {
                d.dy += 1;
            } else {
                if (!d.isDucking) {
                    d.isDucking = true;
                    d.height = d.duckHeight;
                    d.y = this.GROUND_Y - d.height;
                }
            }
        } else {
            if (d.isDucking) {
                d.isDucking = false;
                d.height = d.originalHeight;
                d.y = this.GROUND_Y - d.height;
            }
        }

        if (d.isJumping) {
            d.dy += this.GRAVITY;
            d.y += d.dy;

            if (d.y + d.height >= this.GROUND_Y) {
                d.y = this.GROUND_Y - d.height;
                d.dy = 0;
                d.isJumping = false;
            }
        }
    },

    drawDino() {
        const d = this.dino;
        const animFrame = Math.floor(this.frameCount / 5) % 2;
        
        // Shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.ellipse(d.x + d.width / 2, this.GROUND_Y + 2, d.width / 2, 6, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        if (d.isDucking) {
            // Ducking dino body
            this.ctx.fillStyle = this.COLOR_LIGHT;
            this.ctx.fillRect(d.x, d.y, d.width + 10, d.height);
            
            // Head while ducking
            this.ctx.fillRect(d.x + d.width, d.y + 5, 10, d.height - 10);
            
            // Eye
            this.ctx.fillStyle = "#f7f7f7";
            this.ctx.fillRect(d.x + d.width + 2, d.y + 10, 4, 4);
            
            // Legs animation while ducking
            this.ctx.fillStyle = this.COLOR_LIGHT;
            const legX1 = d.x + 10 + (animFrame * 8);
            this.ctx.fillRect(legX1, d.y + d.height, 6, 8);
            this.ctx.fillRect(legX1 + 15, d.y + d.height, 6, 8);
        } else {
            // Main body
            this.ctx.fillStyle = this.COLOR_LIGHT;
            this.ctx.fillRect(d.x + 8, d.y + 10, d.width - 8, d.height - 25);
            
            // Neck
            this.ctx.fillRect(d.x + d.width - 8, d.y, 10, 25);
            
            // Head
            this.ctx.fillRect(d.x + d.width - 8, d.y, 14, 18);
            
            // Mouth
            this.ctx.fillStyle = "#333";
            this.ctx.fillRect(d.x + d.width + 6, d.y + 12, 2, 4);
            
            // Eye
            this.ctx.fillStyle = "#f7f7f7";
            this.ctx.fillRect(d.x + d.width - 4, d.y + 6, 5, 5);
            this.ctx.fillStyle = "#333";
            this.ctx.fillRect(d.x + d.width - 2, d.y + 8, 2, 2);
            
            // Tail
            this.ctx.fillStyle = this.COLOR_LIGHT;
            const tailY = d.y + 15 + Math.sin(this.frameCount * 0.2) * 3;
            this.ctx.fillRect(d.x, tailY, 12, 8);
            this.ctx.fillRect(d.x - 8, tailY + 2, 8, 4);
            
            // Arms
            this.ctx.fillRect(d.x + 15, d.y + 20, 6, 12);
            this.ctx.fillRect(d.x + 25, d.y + 20, 6, 12);
            
            // Legs animation
            this.ctx.fillStyle = this.COLOR_LIGHT;
            if (d.isJumping) {
                this.ctx.fillRect(d.x + 12, d.y + d.height - 15, 8, 15);
                this.ctx.fillRect(d.x + 24, d.y + d.height - 15, 8, 15);
            } else {
                const legOffset = animFrame * 6;
                this.ctx.fillRect(d.x + 12, d.y + d.height - 18, 8, 18 + legOffset);
                this.ctx.fillRect(d.x + 24, d.y + d.height - 18, 8, 18 - legOffset);
                
                // Feet
                this.ctx.fillRect(d.x + 12, d.y + d.height + legOffset, 10, 3);
                this.ctx.fillRect(d.x + 24, d.y + d.height - legOffset, 10, 3);
            }
        }
    },

    drawObstacles() {
        for (let obs of this.obstacles) {
            this.ctx.fillStyle = this.COLOR_LIGHT;
            if (obs.type === 'cactus') {
                const individualWidth = obs.width / obs.count;
                for(let i=0; i<obs.count; i++) {
                    const baseX = obs.x + (i * individualWidth) + 2;
                    // Main cactus body
                    this.ctx.fillRect(baseX + individualWidth / 4, obs.y, individualWidth / 2, obs.height);
                    
                    // Cactus arms
                    if (obs.height > 50) {
                        this.ctx.fillRect(baseX, obs.y + obs.height * 0.3, individualWidth / 4, obs.height * 0.3);
                        this.ctx.fillRect(baseX + individualWidth * 0.75, obs.y + obs.height * 0.4, individualWidth / 4, obs.height * 0.25);
                    }
                    
                    // Cactus details/spikes
                    this.ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
                    for (let s = 0; s < 5; s++) {
                        this.ctx.fillRect(baseX + individualWidth / 3 - 2, obs.y + (s * obs.height / 5), 2, 1);
                        this.ctx.fillRect(baseX + individualWidth * 0.66, obs.y + (s * obs.height / 5) + 5, 2, 1);
                    }
                    this.ctx.fillStyle = this.COLOR_LIGHT;
                }
            } else {
                // Bird body
                this.ctx.fillRect(obs.x + 8, obs.y + 8, obs.width - 16, obs.height - 8);
                
                // Bird head
                this.ctx.fillRect(obs.x + obs.width - 12, obs.y, 12, 16);
                
                // Beak
                this.ctx.fillRect(obs.x + obs.width - 2, obs.y + 6, 6, 4);
                
                // Eye
                this.ctx.fillStyle = "#f7f7f7";
                this.ctx.fillRect(obs.x + obs.width - 8, obs.y + 4, 3, 3);
                this.ctx.fillStyle = this.COLOR_LIGHT;
                
                // Animated wings
                const wingY = this.frameCount % 20 < 10 ? obs.y - 8 : obs.y + obs.height - 2;
                this.ctx.fillRect(obs.x + 8, wingY, 20, 6);
                this.ctx.fillRect(obs.x + 5, wingY + 2, 8, 3);
                
                // Tail
                this.ctx.fillRect(obs.x, obs.y + obs.height / 2, 10, 6);
            }
        }
    },

    animate() {
        if (!this.isActive) return;
        if (this.isGameOver) return;

        this.ctx.fillStyle = '#f7f7f7';
        this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        
        this.ctx.strokeStyle = this.COLOR_LIGHT;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.GROUND_Y);
        this.ctx.lineTo(this.CANVAS_WIDTH, this.GROUND_Y);
        this.ctx.stroke();

        this.updateDino();
        this.drawDino();

        this.spawnObstacle();

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            this.obstacles[i].x -= this.gameSpeed;

            if (this.obstacles[i].x + this.obstacles[i].width < 0) {
                this.obstacles.splice(i, 1);
            }
        }

        this.drawObstacles();
        this.handleCollisions();
        this.updateScore();

        this.frameCount++;
        
        const self = this;
        this.gameLoopId = requestAnimationFrame(() => self.animate());
    },

    stop() {
        this.isActive = false;
        if (this.gameLoopId) {
            cancelAnimationFrame(this.gameLoopId);
        }
        if (this.keyDownHandler) {
            document.removeEventListener('keydown', this.keyDownHandler);
        }
        if (this.keyUpHandler) {
            document.removeEventListener('keyup', this.keyUpHandler);
        }
    }
};

// ===== GALAXY RUN GAME =====
const galaxyRunGame = {
    canvas: null,
    ctx: null,
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 400,
    GRAVITY: 0.5,
    THRUST: -1.25,
    MAX_VELOCITY: 12,
    PLAYER_SIZE: 30,
    
    LEVELS: [
        { title: "Neon Teal", color: "#00ffff", bg: "#001a1a", goal: 10, speed: 7, spawnRate: 70, type: 'ship' },
        { title: "Vulcan Red", color: "#ff3300", bg: "#1a0500", goal: 25, speed: 8.5, spawnRate: 60, type: 'platform' },
        { title: "Cyber Purple", color: "#bc13fe", bg: "#0d001a", goal: 50, speed: 10, spawnRate: 50, type: 'ship' },
        { title: "Emerald Dash", color: "#00ff41", bg: "#001a00", goal: 75, speed: 11.5, spawnRate: 40, type: 'ship' },
        { title: "Solar Gold", color: "#ffcc00", bg: "#1a1500", goal: 100, speed: 13, spawnRate: 35, type: 'ship' },
        { title: "Abyssal Blue", color: "#0055ff", bg: "#000a1a", goal: 130, speed: 14.5, spawnRate: 30, type: 'platform' },
        { title: "Cosmic White", color: "#ffffff", bg: "#1a1a1a", goal: 170, speed: 16, spawnRate: 25, type: 'ship' }
    ],
    
    gameState: 'START',
    score: 0,
    highScore: 0,
    frameCount: 0,
    currentLevelIndex: 0,
    player: null,
    obstacles: [],
    particles: [],
    stars: [],
    portal: null,
    isPressing: false,
    screenShake: 0,
    jumpBuffer: 0,
    coyoteTime: 0,
    gameLoopId: null,
    isActive: false,
    mouseDownHandler: null,
    mouseUpHandler: null,
    keyDownHandler: null,
    keyUpHandler: null,

    init() {
        this.canvas = document.getElementById('grGameCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = this.CANVAS_WIDTH;
        this.canvas.height = this.CANVAS_HEIGHT;
        
        this.isActive = true;
        this.highScore = parseInt(localStorage.getItem('galaxyRunHighScore')) || 0;
        this.initStars();
        this.setupControls();
        this.resetAll();
        this.animate();
    },

    initStars() {
        this.stars = [];
        for (let i = 0; i < 100; i++) {
            this.stars.push({
                x: Math.random() * this.CANVAS_WIDTH,
                y: Math.random() * this.CANVAS_HEIGHT,
                size: Math.random() * 2,
                speed: Math.random() * 0.5 + 0.1
            });
        }
    },

    resetAll() {
        this.gameState = 'START';
        this.score = 0;
        this.frameCount = 0;
        this.currentLevelIndex = 0;
        this.obstacles = [];
        this.particles = [];
        this.portal = null;
        this.isPressing = false;
        this.screenShake = 0;
        this.jumpBuffer = 0;
        this.coyoteTime = 0;
        this.player = {
            x: 100,
            y: this.CANVAS_HEIGHT / 2,
            vy: 0,
            size: this.PLAYER_SIZE,
            color: '#00ffff',
            rotation: 0,
            onGround: false,
            trail: []
        };
        this.updateScoreUI();
        document.getElementById('gr-message').style.display = 'block';
        document.getElementById('gr-message').innerHTML = 'Click to Start';
    },

    setupControls() {
        const self = this;
        
        if (this.mouseDownHandler) {
            window.removeEventListener('mousedown', this.mouseDownHandler);
        }
        if (this.mouseUpHandler) {
            window.removeEventListener('mouseup', this.mouseUpHandler);
        }
        if (this.keyDownHandler) {
            window.removeEventListener('keydown', this.keyDownHandler);
        }
        if (this.keyUpHandler) {
            window.removeEventListener('keyup', this.keyUpHandler);
        }
        
        this.mouseDownHandler = () => {
            if (!self.isActive) return;
            if (self.gameState === 'START' || self.gameState === 'GAMEOVER') {
                self.startGamePlay();
            } else if (self.gameState === 'PLAYING') {
                self.isPressing = true;
                self.jumpBuffer = 10;
            }
        };
        
        this.mouseUpHandler = () => {
            if (!self.isActive) return;
            self.isPressing = false;
        };
        
        this.keyDownHandler = (e) => {
            if (!self.isActive) return;
            if (e.code === 'Space') {
                self.mouseDownHandler();
                e.preventDefault();
            }
        };
        
        this.keyUpHandler = (e) => {
            if (!self.isActive) return;
            if (e.code === 'Space') {
                self.mouseUpHandler();
            }
        };
        
        window.addEventListener('mousedown', this.mouseDownHandler);
        window.addEventListener('mouseup', this.mouseUpHandler);
        window.addEventListener('keydown', this.keyDownHandler);
        window.addEventListener('keyup', this.keyUpHandler);
    },

    startGamePlay() {
        this.gameState = 'PLAYING';
        document.getElementById('gr-message').style.display = 'none';
    },

    updateScoreUI() {
        const level = this.LEVELS[this.currentLevelIndex];
        document.getElementById('gr-score').innerHTML = `Level: ${this.currentLevelIndex + 1} (${level.title}) | Level Score: ${this.score}/${level.goal} | High Score: ${this.highScore}`;
    },

    spawnObstacle() {
        if (this.portal || this.score >= this.LEVELS[this.currentLevelIndex].goal - 1) return;
        
        const mode = this.LEVELS[this.currentLevelIndex].type;
        const levelColor = this.LEVELS[this.currentLevelIndex].color;
        
        if (mode === 'platform') {
            const rand = Math.random();
            if (rand < 0.4) {
                this.createObstacle('ground', levelColor);
            } else if (rand < 0.8) {
                this.createObstacle('platform', levelColor);
            } else {
                this.createObstacle('ceiling', levelColor);
            }
        } else {
            const type = Math.random() > 0.5 ? 'ground' : 'ceiling';
            this.createObstacle(type, levelColor);
        }
    },

    createObstacle(type, color) {
        const levelFactor = this.currentLevelIndex * 5;
        const width = type === 'platform' ? 100 - levelFactor : 30 + (this.currentLevelIndex * 2);
        const height = type === 'platform' ? 20 : 35 + Math.random() * (50 + levelFactor);
        
        let y;
        if (type === 'ground') {
            y = this.CANVAS_HEIGHT - 20 - height;
        } else if (type === 'ceiling') {
            y = 20;
        } else {
            y = this.CANVAS_HEIGHT - 120 - Math.random() * 100;
        }
        
        this.obstacles.push({
            type: type,
            x: this.CANVAS_WIDTH,
            y: y,
            width: width,
            height: height,
            color: color
        });
    },

    updatePlayer() {
        const mode = this.LEVELS[this.currentLevelIndex].type;
        const jumpScale = 1 + (this.currentLevelIndex * 0.1);
        const levelMaxVel = this.MAX_VELOCITY * jumpScale;
        
        if (this.frameCount % 2 === 0) {
            this.player.trail.unshift({ x: this.player.x, y: this.player.y, rotation: this.player.rotation });
            if (this.player.trail.length > 12) this.player.trail.pop();
        }
        
        if (mode === 'ship') {
            if (this.isPressing) {
                this.player.vy += this.THRUST * jumpScale;
                if (this.frameCount % 2 === 0) {
                    this.particles.push(this.createParticle(this.player.x, this.player.y + this.player.size / 2, this.player.color, 4, -4, (Math.random() - 0.5) * 3));
                }
            } else {
                this.player.vy += this.GRAVITY;
            }
        } else {
            this.player.vy += this.GRAVITY * 1.5;
            
            if (this.player.onGround) {
                this.coyoteTime = 5;
            } else {
                this.coyoteTime--;
            }
            
            if (this.jumpBuffer > 0) this.jumpBuffer--;
            
            if ((this.isPressing || this.jumpBuffer > 0) && this.coyoteTime > 0) {
                this.player.vy = -16 * jumpScale;
                this.player.onGround = false;
                this.coyoteTime = 0;
                this.jumpBuffer = 0;
                for (let i = 0; i < 12; i++) {
                    this.particles.push(this.createParticle(this.player.x + this.player.size / 2, this.player.y + this.player.size, '#fff', 2, (Math.random() - 0.5) * 8, -Math.random() * 6));
                }
            }
        }
        
        if (this.player.vy > levelMaxVel) this.player.vy = levelMaxVel;
        if (this.player.vy < -levelMaxVel * 1.5) this.player.vy = -levelMaxVel * 1.5;
        
        this.player.y += this.player.vy;
        
        if (mode === 'ship') {
            this.player.rotation = this.player.vy * 0.12;
        } else {
            if (!this.player.onGround) {
                this.player.rotation += 0.22;
            } else {
                let targetRot = Math.round(this.player.rotation / (Math.PI/2)) * (Math.PI/2);
                this.player.rotation += (targetRot - this.player.rotation) * 0.3;
            }
        }
        
        this.player.onGround = false;
        if (this.player.y + this.player.size > this.CANVAS_HEIGHT - 20) {
            this.player.y = this.CANVAS_HEIGHT - 20 - this.player.size;
            this.player.vy = 0;
            this.player.onGround = true;
        }
        if (this.player.y < 20) {
            this.player.y = 20;
            this.player.vy = 0;
        }
    },

    createParticle(x, y, color, size, speedX, speedY) {
        return {
            x: x,
            y: y,
            color: color,
            size: size || Math.random() * 5 + 2,
            vx: speedX || (Math.random() - 0.5) * 10,
            vy: speedY || (Math.random() - 0.5) * 10,
            life: 1.0,
            decay: Math.random() * 0.05 + 0.02
        };
    },

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].x += this.particles[i].vx;
            this.particles[i].y += this.particles[i].vy;
            this.particles[i].life -= this.particles[i].decay;
            this.particles[i].vy += 0.2;
            
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    },

    checkCollisions() {
        for (let obs of this.obstacles) {
            const padding = 5;
            if (
                this.player.x + padding < obs.x + obs.width - padding &&
                this.player.x + this.player.size - padding > obs.x + padding &&
                this.player.y + padding < (obs.type === 'ground' ? this.CANVAS_HEIGHT - 20 : obs.y + obs.height) - padding &&
                this.player.y + this.player.size - padding > (obs.type === 'ground' ? obs.y : 20) + padding
            ) {
                this.die();
                return;
            }
            
            if (obs.type === 'platform' && 
                this.player.x + this.player.size > obs.x &&
                this.player.x < obs.x + obs.width &&
                this.player.y + this.player.size > obs.y &&
                this.player.y + this.player.size < obs.y + obs.height + 10 &&
                this.player.vy >= 0) {
                this.player.y = obs.y - this.player.size;
                this.player.vy = 0;
                this.player.onGround = true;
            }
        }
    },

    checkPortal() {
        if (this.portal) {
            if (this.player.x < this.portal.x + this.portal.width &&
                this.player.x + this.player.size > this.portal.x &&
                this.player.y < this.portal.y + this.portal.height &&
                this.player.y + this.player.size > this.portal.y) {
                this.nextLevel();
            }
        }
    },

    die() {
        if (this.gameState === 'PLAYING') {
            this.screenShake = 15;
            for (let i = 0; i < 30; i++) {
                this.particles.push(this.createParticle(this.player.x + this.player.size / 2, this.player.y + this.player.size / 2, this.player.color));
            }
            this.gameOver();
        }
    },

    nextLevel() {
        if (this.currentLevelIndex < this.LEVELS.length - 1) {
            this.currentLevelIndex++;
            this.portal = null;
            this.obstacles = [];
            this.score = 0;
            this.screenShake = 10;
            
            for (let i = 0; i < 20; i++) {
                this.particles.push(this.createParticle(this.CANVAS_WIDTH / 2, this.CANVAS_HEIGHT / 2, '#fff', 5));
            }
            
            document.getElementById('gr-message').innerHTML = `LEVEL ${this.currentLevelIndex + 1}<br><span style="font-size: 20px;">${this.LEVELS[this.currentLevelIndex].title}</span>`;
            document.getElementById('gr-message').style.display = 'block';
            setTimeout(() => {
                if (this.gameState === 'PLAYING') {
                    document.getElementById('gr-message').style.display = 'none';
                }
            }, 1500);
            this.updateScoreUI();
        } else {
            this.gameWin();
        }
    },

    gameWin() {
        this.gameState = 'GAMEOVER';
        this.screenShake = 20;
        this.currentLevelIndex = 0;
        document.getElementById('gr-message').innerHTML = 'YOU CONQUERED THE GALAXY!<br><span style="font-size: 20px;">Click to Replay</span>';
        document.getElementById('gr-message').style.display = 'block';
    },

    gameOver() {
        this.gameState = 'GAMEOVER';
        this.isPressing = false;
        document.getElementById('gr-message').innerHTML = 'CRASHED!<br><span style="font-size: 20px;">Click or Space to Restart</span>';
        document.getElementById('gr-message').style.display = 'block';
    },

    drawPlayer() {
        // Enhanced trail with gradient fade
        this.player.trail.forEach((pos, i) => {
            this.ctx.save();
            this.ctx.globalAlpha = (1 - i / 10) * 0.4;
            this.ctx.translate(pos.x + this.player.size / 2, pos.y + this.player.size / 2);
            this.ctx.rotate(pos.rotation);
            
            const trailGradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, this.player.size / 2);
            trailGradient.addColorStop(0, this.player.color);
            trailGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            this.ctx.fillStyle = trailGradient;
            this.ctx.fillRect(-this.player.size / 2, -this.player.size / 2, this.player.size, this.player.size);
            this.ctx.restore();
        });
        this.ctx.globalAlpha = 1.0;
        
        this.ctx.save();
        this.ctx.translate(this.player.x + this.player.size / 2, this.player.y + this.player.size / 2);
        this.ctx.rotate(this.player.rotation);
        
        // Outer glow
        const outerGlow = this.ctx.createRadialGradient(0, 0, this.player.size / 3, 0, 0, this.player.size);
        outerGlow.addColorStop(0, this.player.color);
        outerGlow.addColorStop(0.7, this.player.color + '66');
        outerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = outerGlow;
        this.ctx.fillRect(-this.player.size, -this.player.size, this.player.size * 2, this.player.size * 2);
        
        // Player body with enhanced gradient
        const grad = this.ctx.createRadialGradient(-this.player.size / 4, -this.player.size / 4, 0, 0, 0, this.player.size);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.3, this.player.color);
        grad.addColorStop(0.8, this.player.color);
        grad.addColorStop(1, this.player.color + '99');
        this.ctx.fillStyle = grad;
        
        this.ctx.shadowBlur = 25;
        this.ctx.shadowColor = this.player.color;
        this.ctx.fillRect(-this.player.size / 2, -this.player.size / 2, this.player.size, this.player.size);
        
        // Inner diamond shape
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -this.player.size / 3);
        this.ctx.lineTo(this.player.size / 3, 0);
        this.ctx.lineTo(0, this.player.size / 3);
        this.ctx.lineTo(-this.player.size / 3, 0);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Pulsing core
        const pulse = Math.sin(Date.now() * 0.01) * 2 + 6;
        const coreGradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, pulse);
        coreGradient.addColorStop(0, '#fff');
        coreGradient.addColorStop(0.5, this.player.color);
        coreGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = coreGradient;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Enhanced border with animated dashes
        this.ctx.strokeStyle = 'white';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([5, 3]);
        this.ctx.lineDashOffset = -Date.now() * 0.05;
        this.ctx.strokeRect(-this.player.size / 2 + 3, -this.player.size / 2 + 3, this.player.size - 6, this.player.size - 6);
        this.ctx.setLineDash([]);
        
        this.ctx.restore();
    },

    drawObstacles() {
        for (let obs of this.obstacles) {
            this.ctx.fillStyle = obs.color;
            
            if (obs.type === 'platform') {
                // Enhanced platform with gradient and glow
                const platformGradient = this.ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
                platformGradient.addColorStop(0, obs.color);
                platformGradient.addColorStop(0.5, obs.color + 'CC');
                platformGradient.addColorStop(1, obs.color + '88');
                this.ctx.fillStyle = platformGradient;
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = obs.color;
                this.ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                
                // Platform pattern
                this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                this.ctx.lineWidth = 1;
                for (let i = obs.x; i < obs.x + obs.width; i += 10) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(i, obs.y);
                    this.ctx.lineTo(i, obs.y + obs.height);
                    this.ctx.stroke();
                }
                
                // Glowing border
                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 3;
                this.ctx.strokeRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height - 4);
                this.ctx.lineWidth = 1;
                this.ctx.strokeStyle = obs.color;
                this.ctx.strokeRect(obs.x + 4, obs.y + 4, obs.width - 8, obs.height - 8);
            } else {
                // Enhanced spike obstacles
                const pulse = Math.sin(this.frameCount * 0.1) * 4;
                this.ctx.shadowBlur = 15 + pulse;
                this.ctx.shadowColor = obs.color;
                
                // Spike gradient
                const spikeGradient = this.ctx.createLinearGradient(
                    obs.x + obs.width / 2, 
                    obs.type === 'ground' ? this.CANVAS_HEIGHT - 20 : 20,
                    obs.x + obs.width / 2,
                    obs.type === 'ground' ? obs.y - pulse : obs.y + obs.height + pulse
                );
                spikeGradient.addColorStop(0, obs.color + '66');
                spikeGradient.addColorStop(0.5, obs.color);
                spikeGradient.addColorStop(1, '#fff');
                this.ctx.fillStyle = spikeGradient;
                
                this.ctx.beginPath();
                if (obs.type === 'ground') {
                    this.ctx.moveTo(obs.x, this.CANVAS_HEIGHT - 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y - pulse);
                    this.ctx.lineTo(obs.x + obs.width, this.CANVAS_HEIGHT - 20);
                } else {
                    this.ctx.moveTo(obs.x, 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height + pulse);
                    this.ctx.lineTo(obs.x + obs.width, 20);
                }
                this.ctx.closePath();
                this.ctx.fill();
                
                // Inner spike detail
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                this.ctx.beginPath();
                if (obs.type === 'ground') {
                    this.ctx.moveTo(obs.x + obs.width / 4, this.CANVAS_HEIGHT - 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height / 3);
                    this.ctx.lineTo(obs.x + obs.width * 0.75, this.CANVAS_HEIGHT - 20);
                } else {
                    this.ctx.moveTo(obs.x + obs.width / 4, 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height * 0.66);
                    this.ctx.lineTo(obs.x + obs.width * 0.75, 20);
                }
                this.ctx.closePath();
                this.ctx.fill();
                
                // Glowing outline
                this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                if (obs.type === 'ground') {
                    this.ctx.moveTo(obs.x, this.CANVAS_HEIGHT - 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y - pulse);
                    this.ctx.lineTo(obs.x + obs.width, this.CANVAS_HEIGHT - 20);
                } else {
                    this.ctx.moveTo(obs.x, 20);
                    this.ctx.lineTo(obs.x + obs.width / 2, obs.y + obs.height + pulse);
                    this.ctx.lineTo(obs.x + obs.width, 20);
                }
                this.ctx.stroke();
            }
            
            this.ctx.shadowBlur = 0;
        }
    },

    drawPortal() {
        if (!this.portal) return;
        
        this.ctx.save();
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = this.portal.color;
        
        this.ctx.beginPath();
        this.ctx.ellipse(this.portal.x + this.portal.width / 2, this.portal.y + this.portal.height / 2, this.portal.width / 2, this.portal.height / 2, 0, 0, Math.PI * 2);
        
        const grad = this.ctx.createRadialGradient(
            this.portal.x + this.portal.width / 2, this.portal.y + this.portal.height / 2, 0,
            this.portal.x + this.portal.width / 2, this.portal.y + this.portal.height / 2, this.portal.width / 2
        );
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.5, this.LEVELS[this.currentLevelIndex].color);
        grad.addColorStop(1, 'transparent');
        
        this.ctx.fillStyle = grad;
        this.ctx.fill();
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([10, 5]);
        this.ctx.lineDashOffset = -this.frameCount * 2;
        this.ctx.stroke();
        
        this.ctx.restore();
    },

    animate() {
        if (!this.isActive) return;
        
        let shakeX = 0, shakeY = 0;
        if (this.screenShake > 0) {
            shakeX = (Math.random() - 0.5) * this.screenShake;
            shakeY = (Math.random() - 0.5) * this.screenShake;
            this.screenShake *= 0.9;
            if (this.screenShake < 1) this.screenShake = 0;
        }
        
        this.ctx.save();
        this.ctx.translate(shakeX, shakeY);
        
        const currentLevel = this.LEVELS[this.currentLevelIndex];
        
        this.ctx.fillStyle = currentLevel.bg;
        this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, this.CANVAS_HEIGHT);
        
        this.ctx.fillStyle = "#fff";
        this.stars.forEach(star => {
            star.x -= star.speed * currentLevel.speed;
            if (star.x < 0) star.x = this.CANVAS_WIDTH;
            this.ctx.fillRect(star.x, star.y, star.size, star.size);
        });
        
        this.ctx.strokeStyle = `rgba(${currentLevel.color === "#00ffff" ? "0,255,255" : "255,255,255"}, 0.08)`;
        this.ctx.lineWidth = 1;
        const offset = (this.frameCount * currentLevel.speed) % 50;
        for (let x = -offset; x < this.CANVAS_WIDTH; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.CANVAS_HEIGHT);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.CANVAS_HEIGHT; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.CANVAS_WIDTH, y);
            this.ctx.stroke();
        }
        
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.CANVAS_WIDTH, 20);
        this.ctx.fillRect(0, this.CANVAS_HEIGHT - 20, this.CANVAS_WIDTH, 20);
        
        this.ctx.strokeStyle = currentLevel.color;
        this.ctx.lineWidth = 3;
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = currentLevel.color;
        this.ctx.beginPath();
        this.ctx.moveTo(0, 20);
        this.ctx.lineTo(this.CANVAS_WIDTH, 20);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.CANVAS_HEIGHT - 20);
        this.ctx.lineTo(this.CANVAS_WIDTH, this.CANVAS_HEIGHT - 20);
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
        
        if (this.gameState === 'PLAYING') {
            this.updatePlayer();
            
            if (this.score >= currentLevel.goal && !this.portal && this.obstacles.length === 0) {
                this.portal = {
                    x: this.CANVAS_WIDTH + 100,
                    y: this.CANVAS_HEIGHT / 2 - 60,
                    width: 60,
                    height: 120,
                    color: '#ffffff'
                };
            }
            
            if (this.frameCount % currentLevel.spawnRate === 0) {
                this.spawnObstacle();
            }
            
            for (let i = this.obstacles.length - 1; i >= 0; i--) {
                this.obstacles[i].x -= currentLevel.speed;
                this.checkCollisions();
                if (this.obstacles[i].x + this.obstacles[i].width < 0) {
                    this.obstacles.splice(i, 1);
                    this.score++;
                    if (this.score > this.highScore) {
                        this.highScore = this.score;
                        localStorage.setItem('galaxyRunHighScore', this.highScore);
                    }
                    this.updateScoreUI();
                }
            }
            
            if (this.portal) {
                this.portal.x -= currentLevel.speed;
                this.checkPortal();
            }
            
            this.updateParticles();
        }
        
        this.drawPortal();
        this.drawObstacles();
        if (this.gameState === 'PLAYING') this.drawPlayer();
        
        this.particles.forEach(p => {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.fillRect(p.x, p.y, p.size, p.size);
            this.ctx.globalAlpha = 1.0;
        });
        
        this.frameCount++;
        this.ctx.restore();
        
        const self = this;
        this.gameLoopId = requestAnimationFrame(() => self.animate());
    },

    stop() {
        this.isActive = false;
        if (this.gameLoopId) {
            cancelAnimationFrame(this.gameLoopId);
        }
        if (this.mouseDownHandler) {
            window.removeEventListener('mousedown', this.mouseDownHandler);
        }
        if (this.mouseUpHandler) {
            window.removeEventListener('mouseup', this.mouseUpHandler);
        }
        if (this.keyDownHandler) {
            window.removeEventListener('keydown', this.keyDownHandler);
        }
        if (this.keyUpHandler) {
            window.removeEventListener('keyup', this.keyUpHandler);
        }
    }
};

// ===== CROSSY ROAD GAME =====
const crossyRoadGame = {
    canvas: null,
    ctx: null,
    GRID_SIZE: 40,
    COLS: 20,
    ROWS: 15,
    PLAYER_START_X: 10,
    PLAYER_START_Y: 13,
    
    LANE_TYPES: { GRASS: 'grass', ROAD: 'road', RIVER: 'river' },
    
    gameRunning: false,
    score: 0,
    highScore: 0,
    frameCount: 0,
    animationId: null,
    isActive: false,
    
    player: null,
    lanes: [],
    
    keyDownHandler: null,
    keyUpHandler: null,
    
    init() {
        this.canvas = document.getElementById('crGameCanvas');
        if (!this.canvas) return;
        
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = this.GRID_SIZE * this.COLS;
        this.canvas.height = this.GRID_SIZE * this.ROWS;
        
        this.isActive = true;
        this.highScore = parseInt(localStorage.getItem('crossyRoadHighScore')) || 0;
        document.getElementById('cr-highScore').textContent = this.highScore;
        
        this.setupControls();
        this.initGame();
        this.gameLoop();
    },
    
    setupControls() {
        const self = this;
        
        if (this.keyDownHandler) {
            document.removeEventListener('keydown', this.keyDownHandler);
        }
        if (this.keyUpHandler) {
            document.removeEventListener('keyup', this.keyUpHandler);
        }
        
        this.keyDownHandler = (e) => {
            if (!self.isActive || !self.gameRunning) return;
            
            switch(e.key) {
                case 'ArrowUp':
                case 'w':
                case 'W':
                    self.player.move(0, -1);
                    e.preventDefault();
                    break;
                case 'ArrowDown':
                case 's':
                case 'S':
                    self.player.move(0, 1);
                    e.preventDefault();
                    break;
                case 'ArrowLeft':
                case 'a':
                case 'A':
                    self.player.move(-1, 0);
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                case 'd':
                case 'D':
                    self.player.move(1, 0);
                    e.preventDefault();
                    break;
            }
        };
        
        document.addEventListener('keydown', this.keyDownHandler);
    },
    
    initGame() {
        this.player = {
            x: this.PLAYER_START_X,
            y: this.PLAYER_START_Y,
            size: this.GRID_SIZE * 0.8,
            color: '#FFB6C1',
            bobOffset: 0,
            
            move: (dx, dy) => {
                if (this.player.moving) return;
                
                const newX = this.player.x + dx;
                const newY = this.player.y + dy;
                
                if (newX < 0 || newX >= this.COLS) return;
                if (newY < 0) return;
                if (newY >= this.ROWS - 1) return;
                
                this.player.x = newX;
                this.player.y = newY;
                
                if (dy < 0) {
                    this.score++;
                    document.getElementById('cr-score').textContent = this.score;
                    
                    if (this.player.y <= 3) {
                        this.scrollWorld();
                    }
                }
            },
            
            isOnLog: () => {
                const lane = this.lanes[this.player.y];
                if (lane && lane.type === this.LANE_TYPES.RIVER) {
                    for (let obstacle of lane.obstacles) {
                        if (obstacle.type === 'log' &&
                            this.player.x >= obstacle.x &&
                            this.player.x < obstacle.x + obstacle.length) {
                            return obstacle;
                        }
                    }
                }
                return null;
            },
            
            checkCollision: () => {
                const lane = this.lanes[this.player.y];
                if (!lane) return false;
                
                if (lane.type === this.LANE_TYPES.RIVER) {
                    return !this.player.isOnLog();
                }
                
                if (lane.type === this.LANE_TYPES.ROAD) {
                    for (let obstacle of lane.obstacles) {
                        if (obstacle.type === 'car' &&
                            Math.abs(this.player.x - obstacle.x) < 1) {
                            return true;
                        }
                    }
                }
                
                return false;
            },
            
            draw: () => {
                const drawX = this.player.x * this.GRID_SIZE + this.GRID_SIZE / 2;
                const drawY = this.player.y * this.GRID_SIZE + this.GRID_SIZE / 2;
                
                this.player.bobOffset = Math.sin(Date.now() / 200) * 2;
                
                // Shadow
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                this.ctx.beginPath();
                this.ctx.ellipse(drawX, drawY + this.player.size / 2 + 2, this.player.size / 2.5, this.player.size / 8, 0, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Body
                const gradient = this.ctx.createRadialGradient(drawX - 5, drawY - 5 + this.player.bobOffset, 5, drawX, drawY + this.player.bobOffset, this.player.size / 2);
                gradient.addColorStop(0, '#FFC9D6');
                gradient.addColorStop(1, this.player.color);
                this.ctx.fillStyle = gradient;
                this.ctx.beginPath();
                this.ctx.arc(drawX, drawY + this.player.bobOffset, this.player.size / 2, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Wings
                this.ctx.fillStyle = '#FFD4E0';
                this.ctx.beginPath();
                this.ctx.ellipse(drawX - 12, drawY + 2 + this.player.bobOffset, 6, 10, -0.3, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.ellipse(drawX + 12, drawY + 2 + this.player.bobOffset, 6, 10, 0.3, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Eyes - white
                this.ctx.fillStyle = '#FFF';
                this.ctx.beginPath();
                this.ctx.arc(drawX - 7, drawY - 6 + this.player.bobOffset, 5, 0, Math.PI * 2);
                this.ctx.arc(drawX + 7, drawY - 6 + this.player.bobOffset, 5, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Eyes - pupils
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(drawX - 7, drawY - 5 + this.player.bobOffset, 3, 0, Math.PI * 2);
                this.ctx.arc(drawX + 7, drawY - 5 + this.player.bobOffset, 3, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Eye shine
                this.ctx.fillStyle = '#FFF';
                this.ctx.beginPath();
                this.ctx.arc(drawX - 6, drawY - 6 + this.player.bobOffset, 1.5, 0, Math.PI * 2);
                this.ctx.arc(drawX + 8, drawY - 6 + this.player.bobOffset, 1.5, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Beak
                this.ctx.fillStyle = '#FFB347';
                this.ctx.beginPath();
                this.ctx.moveTo(drawX, drawY + 2 + this.player.bobOffset);
                this.ctx.lineTo(drawX - 4, drawY + 8 + this.player.bobOffset);
                this.ctx.lineTo(drawX + 4, drawY + 8 + this.player.bobOffset);
                this.ctx.closePath();
                this.ctx.fill();
                
                // Beak outline
                this.ctx.strokeStyle = '#FF9933';
                this.ctx.lineWidth = 1;
                this.ctx.stroke();
                
                // Comb
                this.ctx.fillStyle = '#FF6B9D';
                this.ctx.beginPath();
                this.ctx.arc(drawX - 4, drawY - 16 + this.player.bobOffset, 4, 0, Math.PI * 2);
                this.ctx.arc(drawX, drawY - 18 + this.player.bobOffset, 5, 0, Math.PI * 2);
                this.ctx.arc(drawX + 4, drawY - 16 + this.player.bobOffset, 4, 0, Math.PI * 2);
                this.ctx.fill();
                
                // Feet
                this.ctx.strokeStyle = '#FFB347';
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.moveTo(drawX - 6, drawY + this.player.size / 2);
                this.ctx.lineTo(drawX - 6, drawY + this.player.size / 2 + 5);
                this.ctx.moveTo(drawX + 6, drawY + this.player.size / 2);
                this.ctx.lineTo(drawX + 6, drawY + this.player.size / 2 + 5);
                this.ctx.stroke();
            },
            moving: false
        };
        
        this.lanes = [];
        this.score = 0;
        this.gameRunning = false;
        
        this.generateLanes();
        document.getElementById('cr-score').textContent = this.score;
        document.getElementById('cr-gameOverScreen').classList.add('cr-hidden');
        document.getElementById('cr-startScreen').classList.remove('cr-hidden');
    },
    
    generateLanes() {
        this.lanes = [];
        
        for (let i = 0; i < this.ROWS; i++) {
            let type;
            
            if (i >= this.ROWS - 2) {
                type = this.LANE_TYPES.GRASS;
            } else if (i === 0) {
                type = this.LANE_TYPES.GRASS;
            } else {
                const rand = Math.random();
                if (rand < 0.4) {
                    type = this.LANE_TYPES.ROAD;
                } else if (rand < 0.7) {
                    type = this.LANE_TYPES.RIVER;
                } else {
                    type = this.LANE_TYPES.GRASS;
                }
            }
            
            this.lanes.push(this.createLane(i, type));
        }
    },
    
    createLane(y, type) {
        const lane = {
            y: y,
            type: type,
            obstacles: [],
            speed: 0
        };
        
        if (type === this.LANE_TYPES.ROAD) {
            lane.speed = (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.04);
            this.spawnCars(lane);
        } else if (type === this.LANE_TYPES.RIVER) {
            lane.speed = (Math.random() > 0.5 ? 1 : -1) * (0.015 + Math.random() * 0.025);
            this.spawnLogs(lane);
        }
        
        return lane;
    },
    
    spawnCars(lane) {
        const numCars = 2 + Math.floor(Math.random() * 3);
        const spacing = this.COLS / numCars;
        
        for (let i = 0; i < numCars; i++) {
            const x = i * spacing + Math.random() * spacing;
            lane.obstacles.push({
                x: x,
                y: lane.y,
                type: 'car',
                speed: lane.speed,
                size: this.GRID_SIZE * 0.8
            });
        }
    },
    
    spawnLogs(lane) {
        const numLogs = 2 + Math.floor(Math.random() * 2);
        const spacing = this.COLS / numLogs;
        
        for (let i = 0; i < numLogs; i++) {
            const x = i * spacing + Math.random() * spacing;
            const length = 2 + Math.floor(Math.random() * 2);
            lane.obstacles.push({
                x: x,
                y: lane.y,
                type: 'log',
                speed: lane.speed,
                length: length
            });
        }
    },
    
    scrollWorld() {
        let type;
        const rand = Math.random();
        if (rand < 0.4) {
            type = this.LANE_TYPES.ROAD;
        } else if (rand < 0.7) {
            type = this.LANE_TYPES.RIVER;
        } else {
            type = this.LANE_TYPES.GRASS;
        }
        
        this.lanes.unshift(this.createLane(0, type));
        
        for (let i = 0; i < this.lanes.length; i++) {
            this.lanes[i].y = i;
            for (let obstacle of this.lanes[i].obstacles) {
                obstacle.y = i;
            }
        }
        
        if (this.lanes.length > this.ROWS + 5) {
            this.lanes.pop();
        }
        
        this.player.y += 1;
    },
    
    drawLane(lane) {
        const y = lane.y * this.GRID_SIZE;
        
        if (lane.type === this.LANE_TYPES.GRASS) {
            const grassGradient = this.ctx.createLinearGradient(0, y, 0, y + this.GRID_SIZE);
            grassGradient.addColorStop(0, '#8FD854');
            grassGradient.addColorStop(0.5, '#7EC850');
            grassGradient.addColorStop(1, '#6DB73D');
            this.ctx.fillStyle = grassGradient;
            this.ctx.fillRect(0, y, this.canvas.width, this.GRID_SIZE);
            
            this.ctx.strokeStyle = 'rgba(100, 150, 50, 0.4)';
            this.ctx.lineWidth = 1;
            for (let i = 0; i < 50; i++) {
                const x = (i * 17) % this.canvas.width;
                this.ctx.beginPath();
                this.ctx.moveTo(x, y + this.GRID_SIZE);
                this.ctx.lineTo(x + Math.random() * 4 - 2, y + this.GRID_SIZE - 8);
                this.ctx.stroke();
            }
        } else if (lane.type === this.LANE_TYPES.ROAD) {
            const roadGradient = this.ctx.createLinearGradient(0, y, 0, y + this.GRID_SIZE);
            roadGradient.addColorStop(0, '#4A4A4A');
            roadGradient.addColorStop(0.5, '#404040');
            roadGradient.addColorStop(1, '#383838');
            this.ctx.fillStyle = roadGradient;
            this.ctx.fillRect(0, y, this.canvas.width, this.GRID_SIZE);
            
            this.ctx.fillStyle = 'rgba(50, 50, 50, 0.3)';
            for (let i = 0; i < 30; i++) {
                this.ctx.fillRect(Math.random() * this.canvas.width, y + Math.random() * this.GRID_SIZE, 3, 2);
            }
            
            this.ctx.strokeStyle = '#FFE135';
            this.ctx.lineWidth = 3;
            this.ctx.setLineDash([15, 15]);
            this.ctx.beginPath();
            this.ctx.moveTo(0, y + this.GRID_SIZE / 2);
            this.ctx.lineTo(this.canvas.width, y + this.GRID_SIZE / 2);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        } else if (lane.type === this.LANE_TYPES.RIVER) {
            const waterGradient = this.ctx.createLinearGradient(0, y, 0, y + this.GRID_SIZE);
            waterGradient.addColorStop(0, '#5FA8E8');
            waterGradient.addColorStop(0.5, '#4A90E2');
            waterGradient.addColorStop(1, '#3578C7');
            this.ctx.fillStyle = waterGradient;
            this.ctx.fillRect(0, y, this.canvas.width, this.GRID_SIZE);
            
            const waveOffset = (Date.now() / 1000) % 1;
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            this.ctx.lineWidth = 2;
            for (let i = 0; i < 5; i++) {
                this.ctx.beginPath();
                for (let x = 0; x < this.canvas.width; x += 10) {
                    const waveY = y + this.GRID_SIZE / 2 + Math.sin((x + i * 100 + waveOffset * 100) / 30) * 5;
                    if (x === 0) this.ctx.moveTo(x, waveY);
                    else this.ctx.lineTo(x, waveY);
                }
                this.ctx.stroke();
            }
        }
        
        for (let obstacle of lane.obstacles) {
            this.drawObstacle(obstacle);
        }
    },
    
    drawObstacle(obstacle) {
        if (obstacle.type === 'car') {
            this.drawCar(obstacle);
        } else if (obstacle.type === 'log') {
            this.drawLog(obstacle);
        }
    },
    
    drawCar(obstacle) {
        const drawX = obstacle.x * this.GRID_SIZE + this.GRID_SIZE / 2;
        const drawY = obstacle.y * this.GRID_SIZE + this.GRID_SIZE / 2;
        
        const carColors = [
            { main: '#FFEB99', dark: '#E6D580', light: '#FFF4B3', accent: '#FFD700' },
            { main: '#FFB6D9', dark: '#E6A0C3', light: '#FFCCE6', accent: '#FF69B4' },
            { main: '#D4B5E8', dark: '#BEA0D2', light: '#E6CCFA', accent: '#9370DB' }
        ];
        const colorIndex = Math.abs(Math.floor(obstacle.speed * 100)) % carColors.length;
        const carColor = carColors[colorIndex];
        
        // Enhanced shadow with blur
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(drawX - obstacle.size / 2 + 3, drawY - obstacle.size / 3 + 3, obstacle.size, obstacle.size * 0.66);
        this.ctx.shadowBlur = 0;
        
        // Car body with enhanced gradient
        const gradient = this.ctx.createLinearGradient(drawX, drawY - obstacle.size / 3, drawX, drawY + obstacle.size / 3);
        gradient.addColorStop(0, carColor.light);
        gradient.addColorStop(0.2, carColor.main);
        gradient.addColorStop(0.8, carColor.main);
        gradient.addColorStop(1, carColor.dark);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(drawX - obstacle.size / 2, drawY - obstacle.size / 3, obstacle.size, obstacle.size * 0.66);
        
        // Shiny top edge
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(drawX - obstacle.size / 2, drawY - obstacle.size / 3, obstacle.size, 4);
        
        // Car outline with shadow
        this.ctx.strokeStyle = carColor.dark;
        this.ctx.lineWidth = 2.5;
        this.ctx.strokeRect(drawX - obstacle.size / 2, drawY - obstacle.size / 3, obstacle.size, obstacle.size * 0.66);
        
        // Roof/cabin
        this.ctx.fillStyle = carColor.dark;
        this.ctx.fillRect(drawX - obstacle.size / 3, drawY - obstacle.size / 2.5, obstacle.size * 0.66, obstacle.size * 0.35);
        
        // Enhanced windows with gradient
        const windowGradient = this.ctx.createLinearGradient(drawX, drawY - obstacle.size / 2.5, drawX, drawY - obstacle.size / 5);
        windowGradient.addColorStop(0, 'rgba(180, 220, 255, 0.9)');
        windowGradient.addColorStop(0.5, 'rgba(120, 180, 230, 0.7)');
        windowGradient.addColorStop(1, 'rgba(60, 100, 150, 0.6)');
        this.ctx.fillStyle = windowGradient;
        this.ctx.fillRect(drawX - obstacle.size / 3.5, drawY - obstacle.size / 2.8, obstacle.size * 0.57, obstacle.size * 0.3);
        
        // Window divider
        this.ctx.fillStyle = carColor.dark;
        this.ctx.fillRect(drawX - 1, drawY - obstacle.size / 2.8, 2, obstacle.size * 0.3);
        
        // Window reflections
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.fillRect(drawX - obstacle.size / 3.5, drawY - obstacle.size / 2.8, obstacle.size * 0.25, obstacle.size * 0.12);
        this.ctx.fillRect(drawX + 3, drawY - obstacle.size / 2.8, obstacle.size * 0.15, obstacle.size * 0.08);
        
        // Enhanced headlights/taillights with glow
        const lightX = obstacle.speed > 0 ? drawX + obstacle.size / 2 - 3 : drawX - obstacle.size / 2 + 3;
        this.ctx.shadowBlur = 8;
        this.ctx.shadowColor = obstacle.speed > 0 ? '#FFFFFF' : '#FF4444';
        this.ctx.fillStyle = obstacle.speed > 0 ? '#FFF' : '#FF4444';
        this.ctx.fillRect(lightX, drawY - obstacle.size / 4, 4, 6);
        this.ctx.fillRect(lightX, drawY + obstacle.size / 8, 4, 6);
        this.ctx.shadowBlur = 0;
        
        // Enhanced wheels
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.shadowBlur = 4;
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        this.ctx.beginPath();
        this.ctx.arc(drawX - obstacle.size / 3, drawY + obstacle.size / 3, 7, 0, Math.PI * 2);
        this.ctx.arc(drawX + obstacle.size / 3, drawY + obstacle.size / 3, 7, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Wheel rims
        this.ctx.fillStyle = '#666';
        this.ctx.beginPath();
        this.ctx.arc(drawX - obstacle.size / 3, drawY + obstacle.size / 3, 4, 0, Math.PI * 2);
        this.ctx.arc(drawX + obstacle.size / 3, drawY + obstacle.size / 3, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Wheel shine
        this.ctx.fillStyle = '#999';
        this.ctx.beginPath();
        this.ctx.arc(drawX - obstacle.size / 3, drawY + obstacle.size / 3, 2, 0, Math.PI * 2);
        this.ctx.arc(drawX + obstacle.size / 3, drawY + obstacle.size / 3, 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Side mirror
        this.ctx.fillStyle = carColor.dark;
        this.ctx.fillRect(obstacle.speed > 0 ? drawX - obstacle.size / 2 - 3 : drawX + obstacle.size / 2 + 1, drawY - obstacle.size / 5, 3, 5);
    },
    
    drawLog(obstacle) {
        const drawX = obstacle.x * this.GRID_SIZE;
        const drawY = obstacle.y * this.GRID_SIZE + this.GRID_SIZE / 2;
        const logWidth = obstacle.length * this.GRID_SIZE;
        
        // Enhanced shadow
        this.ctx.shadowBlur = 6;
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.fillRect(drawX + 2, drawY - 10, logWidth, 22);
        this.ctx.shadowBlur = 0;
        
        // Log gradient with more realistic wood texture
        const logGradient = this.ctx.createLinearGradient(drawX, drawY - 14, drawX, drawY + 14);
        logGradient.addColorStop(0, '#5a3a1a');
        logGradient.addColorStop(0.2, '#6b4423');
        logGradient.addColorStop(0.4, '#8B4513');
        logGradient.addColorStop(0.6, '#A0522D');
        logGradient.addColorStop(0.8, '#8B4513');
        logGradient.addColorStop(1, '#5a3a1a');
        this.ctx.fillStyle = logGradient;
        this.ctx.fillRect(drawX, drawY - 14, logWidth, 28);
        
        // Log ends with radial gradient
        const endGradient = this.ctx.createRadialGradient(drawX, drawY, 5, drawX, drawY, 14);
        endGradient.addColorStop(0, '#b8860b');
        endGradient.addColorStop(0.5, '#8B4513');
        endGradient.addColorStop(1, '#654321');
        this.ctx.fillStyle = endGradient;
        this.ctx.beginPath();
        this.ctx.arc(drawX, drawY, 14, Math.PI / 2, Math.PI * 1.5);
        this.ctx.fill();
        
        const endGradient2 = this.ctx.createRadialGradient(drawX + logWidth, drawY, 5, drawX + logWidth, drawY, 14);
        endGradient2.addColorStop(0, '#b8860b');
        endGradient2.addColorStop(0.5, '#8B4513');
        endGradient2.addColorStop(1, '#654321');
        this.ctx.fillStyle = endGradient2;
        this.ctx.beginPath();
        this.ctx.arc(drawX + logWidth, drawY, 14, -Math.PI / 2, Math.PI / 2);
        this.ctx.fill();
        
        // Bark texture with vertical lines
        this.ctx.strokeStyle = '#573d1a';
        this.ctx.lineWidth = 2;
        for (let i = 0; i <= obstacle.length; i++) {
            const x = drawX + i * this.GRID_SIZE;
            this.ctx.globalAlpha = 0.5;
            this.ctx.beginPath();
            this.ctx.moveTo(x, drawY - 14);
            this.ctx.lineTo(x, drawY + 14);
            this.ctx.stroke();
            
            // Additional random bark texture
            if (Math.random() > 0.5) {
                this.ctx.beginPath();
                this.ctx.moveTo(x + 3, drawY - 10);
                this.ctx.lineTo(x + 3, drawY + 10);
                this.ctx.stroke();
            }
        }
        this.ctx.globalAlpha = 1.0;
        
        // Horizontal wood grain lines
        this.ctx.strokeStyle = 'rgba(90, 58, 26, 0.4)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 7; i++) {
            const yOffset = -12 + i * 4;
            this.ctx.beginPath();
            this.ctx.moveTo(drawX, drawY + yOffset);
            this.ctx.lineTo(drawX + logWidth, drawY + yOffset);
            this.ctx.stroke();
        }
        
        // Highlight on top of log
        const highlightGradient = this.ctx.createLinearGradient(drawX, drawY - 14, drawX, drawY - 8);
        highlightGradient.addColorStop(0, 'rgba(160, 82, 45, 0.6)');
        highlightGradient.addColorStop(1, 'rgba(160, 82, 45, 0)');
        this.ctx.fillStyle = highlightGradient;
        this.ctx.fillRect(drawX, drawY - 14, logWidth, 6);
        
        // Tree rings on ends
        this.ctx.strokeStyle = 'rgba(90, 58, 26, 0.5)';
        this.ctx.lineWidth = 1.5;
        for (let r = 4; r < 14; r += 3) {
            this.ctx.beginPath();
            this.ctx.arc(drawX, drawY, r, Math.PI / 2, Math.PI * 1.5);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.arc(drawX + logWidth, drawY, r, -Math.PI / 2, Math.PI / 2);
            this.ctx.stroke();
        }
    },
    
    gameLoop() {
        if (!this.isActive) return;
        if (!this.gameRunning) {
            this.animationId = requestAnimationFrame(() => this.gameLoop());
            return;
        }
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        for (let lane of this.lanes) {
            this.drawLane(lane);
            
            for (let obstacle of lane.obstacles) {
                obstacle.x += obstacle.speed;
                
                if (obstacle.speed > 0 && obstacle.x > this.COLS + obstacle.length) {
                    obstacle.x = -obstacle.length;
                } else if (obstacle.speed < 0 && obstacle.x < -(obstacle.length || 1)) {
                    obstacle.x = this.COLS;
                }
            }
        }
        
        const log = this.player.isOnLog();
        if (log) {
            this.player.x += log.speed;
            
            if (this.player.x < 0 || this.player.x >= this.COLS) {
                this.gameOverFunc();
                this.animationId = requestAnimationFrame(() => this.gameLoop());
                return;
            }
        }
        
        this.player.draw();
        
        if (this.player.checkCollision()) {
            this.gameOverFunc();
            this.animationId = requestAnimationFrame(() => this.gameLoop());
            return;
        }
        
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    },
    
    gameOverFunc() {
        this.gameRunning = false;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('crossyRoadHighScore', this.highScore);
            document.getElementById('cr-highScore').textContent = this.highScore;
        }
        
        document.getElementById('cr-finalScore').textContent = this.score;
        document.getElementById('cr-gameOverScreen').classList.remove('cr-hidden');
    },
    
    startGamePlay() {
        document.getElementById('cr-startScreen').classList.add('cr-hidden');
        document.getElementById('cr-gameOverScreen').classList.add('cr-hidden');
        this.gameRunning = true;
    },
    
    restart() {
        this.initGame();
        this.startGamePlay();
    },
    
    stop() {
        this.isActive = false;
        this.gameRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.keyDownHandler) {
            document.removeEventListener('keydown', this.keyDownHandler);
        }
    }
};

// ===== COLOR MEMORY CHALLENGE GAME =====
const colorMemoryGame = {
    DIFFICULTIES: {
        easy: {
            colors: ['#ef4444', '#3b82f6', '#22c55e', '#fbbf24'],
            speed: 800,
            name: 'Easy'
        },
        medium: {
            colors: ['#ef4444', '#3b82f6', '#22c55e', '#fbbf24', '#a855f7', '#ec4899'],
            speed: 600,
            name: 'Fun'
        },
        hard: {
            colors: ['#ef4444', '#3b82f6', '#22c55e', '#fbbf24', '#a855f7', '#ec4899', '#06b6d4', '#f97316'],
            speed: 400,
            name: 'Hard'
        }
    },
    
    gameState: {
        difficulty: null,
        sequence: [],
        playerSequence: [],
        level: 1,
        score: 0,
        isPlaying: false,
        isShowingSequence: false
    },
    
    isActive: false,
    gameBoard: null,
    startBtn: null,
    backBtn: null,
    levelDisplay: null,
    scoreDisplay: null,
    difficultyDisplay: null,
    messageDisplay: null,
    
    init() {
        this.isActive = true;
        this.gameBoard = document.getElementById('cm-gameBoard');
        this.startBtn = document.getElementById('cm-startBtn');
        this.backBtn = document.getElementById('cm-backBtn');
        this.levelDisplay = document.getElementById('cm-level');
        this.scoreDisplay = document.getElementById('cm-score');
        this.difficultyDisplay = document.getElementById('cm-currentDifficulty');
        this.messageDisplay = document.getElementById('cm-message');
        
        // Reset to menu
        document.getElementById('cm-menu').style.display = 'block';
        document.getElementById('cm-game-screen').style.display = 'none';
    },
    
    startGame(difficulty) {
        this.gameState.difficulty = difficulty;
        this.gameState.sequence = [];
        this.gameState.playerSequence = [];
        this.gameState.level = 1;
        this.gameState.score = 0;
        this.gameState.isPlaying = true;
        
        document.getElementById('cm-menu').style.display = 'none';
        document.getElementById('cm-game-screen').style.display = 'block';
        
        const config = this.DIFFICULTIES[difficulty];
        this.difficultyDisplay.textContent = config.name;
        
        // Create game board
        this.gameBoard.innerHTML = '';
        this.gameBoard.className = 'cm-game-board cm-' + difficulty;
        
        config.colors.forEach((color, index) => {
            const colorBox = document.createElement('div');
            colorBox.className = 'cm-color-box';
            colorBox.style.backgroundColor = color;
            colorBox.dataset.index = index;
            colorBox.addEventListener('click', () => {
                if (!this.gameState.isShowingSequence && this.gameState.isPlaying) {
                    this.handleColorClick(index);
                }
            });
            this.gameBoard.appendChild(colorBox);
        });
        
        this.updateDisplay();
        this.showMessage('Click Start to begin!', 'info');
    },
    
    nextRound() {
        if (this.gameState.isShowingSequence) return;
        
        this.gameState.playerSequence = [];
        this.addToSequence();
        this.showSequence();
    },
    
    addToSequence() {
        const config = this.DIFFICULTIES[this.gameState.difficulty];
        const randomIndex = Math.floor(Math.random() * config.colors.length);
        this.gameState.sequence.push(randomIndex);
    },
    
    showSequence() {
        const self = this;
        this.gameState.isShowingSequence = true;
        this.startBtn.disabled = true;
        this.disableColorBoxes(true);
        
        this.showMessage('Watch carefully...', 'info');
        
        setTimeout(async () => {
            const config = self.DIFFICULTIES[self.gameState.difficulty];
            
            for (let i = 0; i < self.gameState.sequence.length; i++) {
                const colorIndex = self.gameState.sequence[i];
                await self.highlightColor(colorIndex);
                await self.sleep(config.speed);
            }
            
            self.gameState.isShowingSequence = false;
            self.disableColorBoxes(false);
            self.showMessage('Your turn! Repeat the sequence.', 'info');
            self.startBtn.disabled = false;
        }, 1000);
    },
    
    highlightColor(index) {
        const self = this;
        return new Promise(resolve => {
            const colorBox = this.gameBoard.children[index];
            colorBox.classList.add('cm-active');
            
            setTimeout(() => {
                colorBox.classList.remove('cm-active');
                resolve();
            }, 300);
        });
    },
    
    handleColorClick(index) {
        const self = this;
        this.highlightColor(index).then(() => {
            self.gameState.playerSequence.push(index);
            
            const currentStep = self.gameState.playerSequence.length - 1;
            
            // Check if current click is correct
            if (self.gameState.playerSequence[currentStep] !== self.gameState.sequence[currentStep]) {
                self.gameOver();
                return;
            }
            
            // Check if sequence is complete
            if (self.gameState.playerSequence.length === self.gameState.sequence.length) {
                self.gameState.level++;
                self.gameState.score += self.gameState.sequence.length * 10;
                self.updateDisplay();
                self.showMessage('Great job! Level up! 🎉', 'success');
                
                self.disableColorBoxes(true);
                setTimeout(() => {
                    self.nextRound();
                }, 1500);
            }
        });
    },
    
    gameOver() {
        const self = this;
        this.gameState.isPlaying = false;
        this.disableColorBoxes(true);
        this.startBtn.disabled = true;
        
        this.showMessage(`Game Over! Final Score: ${this.gameState.score}`, 'error');
        
        setTimeout(() => {
            self.showMessage('Click Back to Menu to try again!', 'info');
            self.startBtn.disabled = false;
            self.startBtn.textContent = 'Restart';
            const oldOnClick = self.startBtn.onclick;
            self.startBtn.onclick = () => {
                self.startBtn.textContent = 'Start';
                self.startBtn.onclick = () => self.nextRound();
                self.startGame(self.gameState.difficulty);
            };
        }, 2000);
    },
    
    backToMenu() {
        document.getElementById('cm-menu').style.display = 'block';
        document.getElementById('cm-game-screen').style.display = 'none';
        this.gameState.isPlaying = false;
        this.startBtn.textContent = 'Start';
        this.startBtn.onclick = () => this.nextRound();
    },
    
    disableColorBoxes(disabled) {
        document.querySelectorAll('.cm-color-box').forEach(box => {
            if (disabled) {
                box.classList.add('cm-disabled');
            } else {
                box.classList.remove('cm-disabled');
            }
        });
    },
    
    updateDisplay() {
        this.levelDisplay.textContent = this.gameState.level;
        this.scoreDisplay.textContent = this.gameState.score;
    },
    
    showMessage(text, type) {
        this.messageDisplay.textContent = text;
        this.messageDisplay.className = 'cm-message cm-' + type;
    },
    
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
    
    stop() {
        this.isActive = false;
        this.gameState.isPlaying = false;
    }
};
