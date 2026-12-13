/**
 * Runs the Next.js standalone server (server.js) in WEB_CONCURRENCY processes that share one port.
 *
 * One Node process renders one page at a time (React SSR is CPU work), so a single process uses one CPU core
 * whatever the server has. The primary process only forks the workers and restarts one that dies; Linux hands
 * the incoming connections to the workers in turn. Each worker is a full, independent Next server.
 *
 * WEB_CONCURRENCY=1 runs server.js directly, as before.
 */
const cluster = require("node:cluster");

const workers = Math.max(1, Number.parseInt(process.env.WEB_CONCURRENCY || "2", 10) || 1);

if (workers === 1 || !cluster.isPrimary) {
  require("./server.js");
} else {
  let stopping = false;

  console.log(`[cluster] primary ${process.pid}: starting ${workers} Next.js workers`);
  for (let i = 0; i < workers; i++) cluster.fork();

  cluster.on("exit", (worker, code, signal) => {
    if (stopping) {
      if (Object.keys(cluster.workers).length === 0) process.exit(0);
      return;
    }
    console.error(`[cluster] worker ${worker.process.pid} exited (${signal || code}), starting a new one`);
    // A short pause: a worker that dies at start does not turn into a restart loop that eats the CPU
    setTimeout(() => cluster.fork(), 1000);
  });

  // docker stop / restart: pass the signal to the workers and leave when they are gone
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => {
      if (stopping) return;
      stopping = true;
      console.log(`[cluster] ${signal}: stopping the workers`);
      for (const worker of Object.values(cluster.workers)) worker.process.kill(signal);
      setTimeout(() => process.exit(0), 10000).unref();
    });
  }
}
