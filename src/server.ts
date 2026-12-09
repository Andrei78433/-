import { app } from './app';

const rawPort = process.env.PORT ?? '3000';
const port = Number(rawPort);

if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
  console.error('Invalid PORT: expected an integer from 1 to 65535');
  process.exitCode = 1;
} else {
  const server = app.listen(port, () => {
    console.log(`CampusHub API listening on port ${port} (${app.get('env')})`);
  });
  server.on('error', (error) => {
    console.error(`CampusHub API failed to start: ${error.message}`);
    process.exitCode = 1;
  });
}
