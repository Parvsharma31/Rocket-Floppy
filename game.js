class Rocket {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = 50;
        this.y = canvas.height / 2;
        this.width = 60;  // Increased size
        this.height = 60; // Increased size
        this.velocity = 0;
        this.gravity = 0.5;
        this.lift = -8;
    }

    draw(ctx) {
        ctx.font = '60px Arial'; // Increased font size
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.velocity * 0.1);
        ctx.fillText('🚀', 0, 0);
        ctx.restore();
    }

    update() {
        this.velocity += this.gravity;
        this.y += this.velocity;

        if (this.y + this.height / 2 > this.canvas.height) {
            this.y = this.canvas.height - this.height / 2;
            this.velocity = 0;
        }
        if (this.y - this.height / 2 < 0) {
            this.y = this.height / 2;
            this.velocity = 0;
        }
    }

    flap() {
        this.velocity = this.lift;
    }
}

class Obstacle {
    constructor(canvas) {
        this.canvas = canvas;
        this.x = canvas.width;
        this.y = Math.random() * (canvas.height - 100) + 50;
        this.speed = 5;
        this.markedForDeletion = false;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.1;
    }

    update() {
        this.x -= this.speed;
        this.rotation += this.rotationSpeed;
        if (this.x + this.width < 0) this.markedForDeletion = true;
    }

    draw(ctx) {
        ctx.font = `${this.width}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillText(this.emoji, 0, 0);
        ctx.restore();
    }
}

class Meteor extends Obstacle {
    constructor(canvas) {
        super(canvas);
        // Variable sizes: Small (30-50), Medium (50-70), Big (70-90)
        this.sizeCategory = Math.random();
        let size;
        if (this.sizeCategory < 0.33) {
            size = Math.random() * 20 + 30; // Small
        } else if (this.sizeCategory < 0.66) {
            size = Math.random() * 20 + 50; // Medium
        } else {
            size = Math.random() * 20 + 70; // Big
        }
        this.width = size;
        this.height = size;
        this.emoji = '☄️';
    }
}

class Alien extends Obstacle {
    constructor(canvas) {
        super(canvas);
        const size = Math.random() * 30 + 40; // Medium-ish size
        this.width = size;
        this.height = size;
        const alienEmojis = ['👾', '👽', '🛸'];
        this.emoji = alienEmojis[Math.floor(Math.random() * alienEmojis.length)];
        // Aliens might move slightly differently or faster? For now just standard.
        this.speed = 6; // Slightly faster than meteors
    }
}

class SoundController {
    constructor() {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.bgMusic = new Audio('music.mp3');
        this.bgMusic.loop = true;
        this.bgMusic.volume = 0.5;
    }

    startMusic() {
        // User interaction required to start audio context and music
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        this.bgMusic.play().catch(e => console.log("Music play failed (file might be missing):", e));
    }

    stopMusic() {
        this.bgMusic.pause();
        this.bgMusic.currentTime = 0;
    }

    playCollisionSound() {
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        const oscillator = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();

        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, this.audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(40, this.audioCtx.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.5, this.audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        oscillator.start();
        oscillator.stop(this.audioCtx.currentTime + 0.3);
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.rocket = new Rocket(this.canvas);
        this.obstacles = [];
        this.stars = [];

        try {
            this.sound = new SoundController();
        } catch (e) {
            console.error("Audio not supported", e);
        }

        // Initialize Starfield
        for (let i = 0; i < 150; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 2,
                speed: Math.random() * 3 + 0.5
            });
        }

        this.timer = 0;
        this.interval = 100;
        this.score = 0;
        this.gameOver = false;
        this.gameStarted = false; // New state to handle audio start interaction

        this.handleInput = this.handleInput.bind(this);
        window.addEventListener('keydown', this.handleInput);
        window.addEventListener('mousedown', this.handleInput);
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.rocket.canvas = this.canvas;
        });

        this.lastTime = 0;
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    handleInput(e) {
        // Initial start to enable audio
        if (!this.gameStarted) {
            if (e.type === 'mousedown' || e.code === 'Space') {
                this.gameStarted = true;
                if (this.sound) this.sound.startMusic();
            }
            return;
        }

        if (this.gameOver) {
            if (e.type === 'mousedown' || e.code === 'Space') {
                this.restart();
            }
            return;
        }

        if (e.type === 'mousedown' || e.code === 'Space') {
            this.rocket.flap();
        }
    }

    restart() {
        this.rocket = new Rocket(this.canvas);
        this.obstacles = [];
        this.score = 0;
        this.gameOver = false;
        this.timer = 0;
        if (this.sound) this.sound.startMusic(); // Restart music
    }

    checkCollision(rocket, obstacle) {
        const dx = rocket.x - obstacle.x;
        const dy = rocket.y - obstacle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // Combine radii (roughly half width)
        return distance < (rocket.width / 2 + obstacle.width / 2) * 0.7; // Adjusted collider
    }

    update() {
        if (!this.gameStarted || this.gameOver) return;

        this.rocket.update();

        if (this.timer >= this.interval) {
            // Randomly spawn Meteor or Alien
            if (Math.random() > 0.3) {
                this.obstacles.push(new Meteor(this.canvas));
            } else {
                this.obstacles.push(new Alien(this.canvas));
            }

            this.timer = 0;
            this.interval = Math.random() * 50 + 60; // Adjusted spawn rate
        } else {
            this.timer++;
        }

        this.stars.forEach(star => {
            star.x -= star.speed;
            if (star.x < 0) {
                star.x = this.canvas.width;
                star.y = Math.random() * this.canvas.height;
            }
        });

        this.obstacles.forEach(object => {
            object.update();
            if (this.checkCollision(this.rocket, object)) {
                this.gameOver = true;
                if (this.sound) {
                    this.sound.stopMusic();
                    this.sound.playCollisionSound();
                }
            }
        });

        this.obstacles = this.obstacles.filter(obj => !obj.markedForDeletion);

        if (!this.gameOver) this.score++;
    }

    draw() {
        this.ctx.fillStyle = '#0a0a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = 'white';
        this.stars.forEach(star => {
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        });

        this.rocket.draw(this.ctx);
        this.obstacles.forEach(object => object.draw(this.ctx));

        this.ctx.fillStyle = 'white';
        this.ctx.font = '30px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Score: ' + this.score, 20, 50);

        if (!this.gameStarted) {
            this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = 'white';
            this.ctx.font = '40px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Click to Start', this.canvas.width / 2, this.canvas.height / 2);
        } else if (this.gameOver) {
            this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = 'white';
            this.ctx.font = '50px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.font = '20px Arial';
            this.ctx.fillText('Press Space or Click to Restart', this.canvas.width / 2, this.canvas.height / 2 + 50);
            this.ctx.textAlign = 'left';
        }
    }

    loop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update();
        this.draw();

        requestAnimationFrame(this.loop);
    }
}

window.onload = () => {
    new Game();
};
