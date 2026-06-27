let API_BASE = '';

async function getAPIBase() {
  if (API_BASE) return API_BASE;

  if (window.electronAPI) {
    const port = await window.electronAPI.getServerPort();
    API_BASE = `http://localhost:${port}`;
  } else {
    API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';
  }

  return API_BASE;
}

export default getAPIBase;
