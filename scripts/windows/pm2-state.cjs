const pm2 = require('pm2');

pm2.connect((connectError) => {
  if (connectError) {
    console.log('[]');
    process.exitCode = 1;
    return;
  }
  pm2.list((listError, processes) => {
    if (listError) {
      console.log('[]');
      process.exitCode = 1;
    } else {
      const summary = processes.map((app) => ({
        name: app.name,
        pid: app.pid,
        status: app.pm2_env?.status || 'unknown',
        restartCount: app.pm2_env?.restart_time || 0
      }));
      console.log(JSON.stringify(summary));
    }
    pm2.disconnect();
  });
});
