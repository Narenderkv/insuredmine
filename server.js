// server.js
// Master process: forks server as a child and monitors child's CPU (restarts when >70%)
// If child is started with WORKER=true, it runs the actual app.

const { fork } = require('child_process');
const pidusage = require('pidusage');
require('dotenv').config();

const CPU_THRESHOLD = 70; // percent
const CHECK_INTERVAL_MS = 5000; // check every 5s

if (process.env.WORKER === 'true') {
    // run app
    require('./app');
} else {
    // master process - spawn child
    let child = null;

    function spawnChild() {
        console.log('[master] spawning child server...');
        child = fork(__filename, [], {
            env: { ...process.env, WORKER: 'true' },
            stdio: 'inherit'
        });

        child.on('exit', (code, signal) => {
            console.log(`[master] child exited with code ${code} signal ${signal}. Respawning in 1s...`);
            setTimeout(spawnChild, 1000);
        });

        monitorChild();
    }

    let monitorInterval = null;

    function monitorChild() {
        if (monitorInterval) clearInterval(monitorInterval);
        monitorInterval = setInterval(async () => {
            if (!child || child.killed) return;
            try {
                const stats = await pidusage(child.pid);
                const cpu = stats.cpu;
                // pidusage returns cpu percent for the process
                // log briefly
                console.log(`[master] child PID ${child.pid} CPU ${cpu.toFixed(2)}%`);
                if (cpu > CPU_THRESHOLD) {
                    console.log(`[master] CPU ${cpu.toFixed(2)}% > ${CPU_THRESHOLD}%. Restarting child...`);
                    child.kill();
                    // child 'exit' handler will respawn
                }
            } catch (err) {
                console.error('[master] pidusage error:', err.message || err);
            }
        }, CHECK_INTERVAL_MS);
    }

    spawnChild();
}
