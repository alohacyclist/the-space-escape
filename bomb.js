// Bomb pickup: a glowing "B" drifts down the screen. Flying into it destroys
// every object and enemy shot within BOMB_RADIUS around the spaceship.
const BOMB_RADIUS = 250;
const BOMB_PICKUP_RADIUS = 22;
const BOMB_SPAWN_MS = 20000; // on average one bomb every 20 seconds
const BOMB_BOSS_HITS = 3; // the endboss needs 10 hits, so a bomb is not a one-shot
const SHOCKWAVE_MS = 400;

let bombArr = [];
let shockwaveArr = [];

class Bomb {
	constructor(x) {
		this.x = x;
		this.y = -BOMB_PICKUP_RADIUS;
		this.velocity = 1.5;
		this.age = 0;
	}

	draw() {
		this.age += dt;
		this.y += this.velocity * dt;
		const pulse = 1 + Math.sin(this.age / 6) * 0.15;
		ctx.save();
		ctx.shadowColor = "rgb(255, 140, 0)";
		ctx.shadowBlur = 25;
		ctx.fillStyle = "rgb(255, 170, 0)";
		ctx.beginPath();
		ctx.arc(this.x, this.y, BOMB_PICKUP_RADIUS * pulse, 0, Math.PI * 2);
		ctx.fill();
		ctx.shadowBlur = 0;
		ctx.fillStyle = "black";
		ctx.font = "bold 22px Arial";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText("B", this.x, this.y + 1);
		ctx.restore();
	}
}

// expanding ring that shows the blast radius
class Shockwave {
	constructor(x, y) {
		this.x = x;
		this.y = y;
		this.time = 0;
	}

	draw() {
		this.time += dt * FRAME_MS;
		const progress = Math.min(this.time / SHOCKWAVE_MS, 1);
		ctx.save();
		ctx.globalAlpha = 1 - progress;
		ctx.strokeStyle = "rgb(255, 170, 0)";
		ctx.lineWidth = 6;
		ctx.beginPath();
		ctx.arc(this.x, this.y, BOMB_RADIUS * progress, 0, Math.PI * 2);
		ctx.stroke();
		ctx.restore();
	}
}

function explodeAt(x, y) {
	for (let i = 0; i <= 10; i++) {
		explosionArr.push(
			new Explosion(x, y, 3, {
				x: Math.random() - 0.5,
				y: Math.random() - 0.5,
			})
		);
	}
}

function detonateBomb(x, y) {
	hit.play();
	shockwaveArr.push(new Shockwave(x, y));
	objectArray.forEach((object) => {
		if (
			!object.dead &&
			hitCircles(x, object.centerX(), y, object.centerY(), BOMB_RADIUS, object.w / 2)
		) {
			explodeAt(object.centerX(), object.centerY());
			object.dead = true;
			// shooting objects costs points in levels 1-2, so the bomb gives none there
			if (level > 2) score += 50;
		}
	});
	enemyArr.forEach((enemyWeapon) => {
		if (
			!enemyWeapon.dead &&
			hitCircles(x, enemyWeapon.x, y, enemyWeapon.y, BOMB_RADIUS, 0)
		) {
			explodeAt(enemyWeapon.x, enemyWeapon.y);
			enemyWeapon.dead = true;
			score += 20;
		}
	});
	endbossArr.forEach((boss) => {
		if (hitCircles(x, boss.centerX(), y, boss.centerY(), BOMB_RADIUS, boss.w / 2)) {
			explodeAt(boss.centerX(), boss.centerY());
			endbossHits += BOMB_BOSS_HITS;
		}
	});
}

// called once per frame from updateCanvas
function updateBombs() {
	const canSpawn = level <= 10 && !won && bombArr.length === 0;
	if (canSpawn && Math.random() < (dt * FRAME_MS) / BOMB_SPAWN_MS) {
		bombArr.push(new Bomb(calcRandomNum(50, canvas.width - 50)));
	}
	const shipX = spaceship.x + spaceship.w / 2;
	const shipY = spaceship.y + spaceship.h / 2;
	bombArr.forEach((bomb) => {
		bomb.draw();
		if (hitCircles(shipX, bomb.x, shipY, bomb.y, 58, BOMB_PICKUP_RADIUS)) {
			bomb.dead = true;
			detonateBomb(shipX, shipY);
		}
	});
	shockwaveArr.forEach((shockwave) => shockwave.draw());
	bombArr = bombArr.filter(
		(bomb) => !bomb.dead && bomb.y < canvas.height + BOMB_PICKUP_RADIUS
	);
	shockwaveArr = shockwaveArr.filter((shockwave) => shockwave.time < SHOCKWAVE_MS);
}

function resetBombs() {
	bombArr = [];
	shockwaveArr = [];
}
