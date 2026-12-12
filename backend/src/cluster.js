const cluster = require('cluster');
const os = require('os');

const workerCount = Math.max(
  1,
  Number(process.env.WORKERS) || Math.min(4, os.cpus().length)
);

if (cluster.isPrimary) {
  console.log(
    `EventSphere cluster primary ${process.pid} spawning ${workerCount} stateless API workers`
  );

  for (let i = 0; i < workerCount; i += 1) {
    cluster.fork({ INSTANCE_ID: `worker-${i + 1}` });
  }

  cluster.on('exit', (worker, code) => {
    console.warn(
      `API worker ${worker.process.pid} exited (code ${code}). Spawning replacement...`
    );
    cluster.fork();
  });
} else {
  require('./server');
}
