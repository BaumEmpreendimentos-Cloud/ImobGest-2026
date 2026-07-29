const isNode = typeof window === 'undefined';
const windowObj = isNode ? { localStorage: new Map(), sessionStorage: new Map() } : window;
const storage = windowObj.localStorage;
const sessionStore = windowObj.sessionStorage || storage;

const toSnakeCase = (str) => {
	return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

const getAppParamValue = (paramName, { defaultValue = undefined, removeFromUrl = false } = {}) => {
	if (isNode) {
		return defaultValue;
	}
	const storageKey = `base44_${toSnakeCase(paramName)}`;
	const urlParams = new URLSearchParams(window.location.search);
	const searchParam = urlParams.get(paramName);
	if (removeFromUrl) {
		urlParams.delete(paramName);
		const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""
			}${window.location.hash}`;
		window.history.replaceState({}, document.title, newUrl);
	}
	if (searchParam) {
		storage.setItem(storageKey, searchParam);
		return searchParam;
	}
	if (defaultValue) {
		storage.setItem(storageKey, defaultValue);
		return defaultValue;
	}
	const storedValue = storage.getItem(storageKey);
	if (storedValue) {
		return storedValue;
	}
	return null;
}

// Session heartbeat: detect browser close across ALL browsers (including Firefox,
// which restores sessionStorage when "Restore Previous Session" is enabled).
// While the app is open, a timestamp is updated periodically in localStorage.
// On load, if the timestamp is stale, the session is considered expired and the
// token is cleared from localStorage.
const HEARTBEAT_KEY = 'base44_session_heartbeat';
const HEARTBEAT_STALE_MS = 60 * 1000; // 60s without heartbeat = browser was closed

const checkSessionExpiry = () => {
	if (isNode || !window.localStorage) return;

	// Clean up old sessionStorage tokens from previous interception approach
	try {
		sessionStore.removeItem('base44_access_token');
		sessionStore.removeItem('token');
	} catch (e) {}

	const lastHeartbeat = storage.getItem(HEARTBEAT_KEY);
	if (lastHeartbeat) {
		const age = Date.now() - parseInt(lastHeartbeat, 10);
		if (isNaN(age) || age > HEARTBEAT_STALE_MS) {
			// Session expired — browser was closed
			storage.removeItem('base44_access_token');
			storage.removeItem('token');
			storage.removeItem(HEARTBEAT_KEY);
		}
	}
};

checkSessionExpiry();

const getAppParams = () => {
	if (getAppParamValue("clear_access_token") === 'true') {
		storage.removeItem('base44_access_token');
		storage.removeItem('token');
		storage.removeItem(HEARTBEAT_KEY);
	}

	// Handle URL token (e.g., after OAuth redirect)
	const urlParams = new URLSearchParams(isNode ? '' : window.location.search);
	const urlToken = urlParams.get('access_token');
	if (urlToken) {
		storage.setItem('base44_access_token', urlToken);
		storage.setItem('token', urlToken);
		urlParams.delete('access_token');
		if (!isNode) {
			const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}${window.location.hash}`;
			window.history.replaceState({}, document.title, newUrl);
		}
	}

	return {
		appId: getAppParamValue("app_id", { defaultValue: import.meta.env.VITE_BASE44_APP_ID }),
		token: storage.getItem('base44_access_token'),
		fromUrl: getAppParamValue("from_url", { defaultValue: window.location.href }),
		functionsVersion: getAppParamValue("functions_version", { defaultValue: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION }),
		appBaseUrl: getAppParamValue("app_base_url", { defaultValue: import.meta.env.VITE_BASE44_APP_BASE_URL }),
	}
}


export const appParams = {
	...getAppParams()
}