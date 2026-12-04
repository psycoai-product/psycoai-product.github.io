const sessionKey = 'psycoai-research-token';
const endpoint = 'https://xin-xing-experiment-demo.vigilantcupcake4.chatgpt.site/api/research/';
let live = false;

export function researchActive() { return live; }
export function clearResearch() { sessionStorage.removeItem(sessionKey); }

export function researchClient(demoRequest) {
  return async function request(path, { body, signal } = {}) {
    const action = path.slice('/api/'.length);
    let token = sessionStorage.getItem(sessionKey);
    if (action === 'start' && live && !token) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem(sessionKey, token);
    }
    if (action !== 'state' && !live) return demoRequest(path, { body, signal });
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(endpoint + action, { method: body === undefined ? 'GET' : 'POST', headers, credentials: 'omit',
        signal, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch (error) {
      if (action === 'state' && !token) return demoRequest(path, { body, signal });
      if (signal?.aborted) throw error;
      throw Error('暂时无法连接正式服务，请稍后重试。');
    }
    if (action === 'state' && !token && response.status === 404) return demoRequest(path, { body, signal });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || '正式服务暂不可用。');
    if (action === 'state') {
      if (!data.available && !token) return demoRequest(path, { body, signal });
      if (!data.available) throw Error('正式采集当前未开放，请稍后重试。');
      live = true;
    }
    if (action === 'withdraw') clearResearch();
    return { json: async () => data };
  };
}
