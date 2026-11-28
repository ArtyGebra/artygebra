export function startProcessing(file, settings, onMessage) {
  const worker = new Worker(new URL('../workers/processing.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.result || data.error) worker.terminate();
    onMessage(data);
  };
  worker.onerror = event => {
    console.error(event.message);
    worker.terminate();
    onMessage({ error: 'worker' });
  };
  worker.onmessageerror = () => {
    worker.terminate();
    onMessage({ error: 'worker' });
  };
  try {
    worker.postMessage({ file, settings });
  } catch (error) {
    worker.terminate();
    throw error;
  }
  return () => worker.terminate();
}
