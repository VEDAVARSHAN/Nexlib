(function () {
    var canvas = document.getElementById('booksCanvas');
    var ctx = canvas.getContext('2d');

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    var mouse = { x: -1000, y: -1000 };
    window.addEventListener('mousemove', function(e) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    // Sparkle Particles
    var particles = [];
    function createParticle(x, y) {
        return {
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 10,
            size: Math.random() * 2 + 1,
            color: Math.random() > 0.5 ? '#00e5ff' : '#7b2fff',
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 1.0,
            decay: Math.random() * 0.03 + 0.02
        };
    }

    var time = 0;

    function drawAurora() {
        ctx.save();
        var gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, 'rgba(123, 47, 255, 0)');
        gradient.addColorStop(0.2, 'rgba(123, 47, 255, 0.15)');
        gradient.addColorStop(0.5, 'rgba(0, 229, 255, 0.2)');
        gradient.addColorStop(0.8, 'rgba(123, 47, 255, 0.15)');
        gradient.addColorStop(1, 'rgba(123, 47, 255, 0)');

        ctx.fillStyle = gradient;
        
        // Draw multiple overlapping waves
        for (var i = 0; i < 3; i++) {
            ctx.beginPath();
            var yOffset = canvas.height * 0.5 + Math.sin(time * 0.5 + i) * 100;
            ctx.moveTo(0, yOffset);
            
            for (var x = 0; x <= canvas.width; x += 50) {
                var y = yOffset + Math.sin(x * 0.001 + time + i) * 50;
                ctx.lineTo(x, y);
            }
            
            ctx.lineTo(canvas.width, canvas.height);
            ctx.lineTo(0, canvas.height);
            ctx.closePath();
            ctx.globalAlpha = 0.3;
            ctx.fill();
        }
        ctx.restore();
    }

    function drawGrid() {
        var spacing = 45;
        var dotColor = 'rgba(255, 255, 255, 0.12)';
        ctx.fillStyle = dotColor;

        for (var x = spacing/2; x < canvas.width; x += spacing) {
            for (var y = spacing/2; y < canvas.height; y += spacing) {
                var dx = x - mouse.x;
                var dy = y - mouse.y;
                var dist = Math.sqrt(dx*dx + dy*dy);
                
                var opacity = 0.12;
                var size = 1;

                if (dist < 250) {
                    opacity = 0.12 + (1 - dist/250) * 0.5;
                    size = 1 + (1 - dist/250) * 1.5;
                    ctx.fillStyle = 'rgba(0, 229, 255, ' + opacity + ')';
                } else {
                    ctx.fillStyle = dotColor;
                }

                ctx.beginPath();
                ctx.arc(x, y, size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function updateParticles() {
        // Create ripples/sparkles on movement
        if (mouse.x > 0 && Math.random() > 0.3) {
            particles.push(createParticle(mouse.x, mouse.y));
        }

        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            
            if (p.life <= 0) {
                particles.splice(i, 1);
            } else {
                ctx.save();
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.shadowBlur = 15;
                ctx.shadowColor = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    }

    function tick() {
        time += 0.01;
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        drawAurora();
        drawGrid();
        updateParticles();

        requestAnimationFrame(tick);
    }

    tick();
})();
