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

// Intercept localStorage for auth token keys — redirect to sessionStorage
// so tokens don't persist across browser restarts.
// The SDK (@base44/sdk) writes tokens to localStorage via setToken(); this
// interception ensures those writes go to sessionStorage instead.
const TOKEN_KEYS = ['base44_access_token', 'token'];
let _origGetItem = null;
let _origSetItem = null;
let _origRemoveItem = null;

if (!isNode && window.localStorage && window.sessionStorage) {
	_origGetItem = window.localStorage.getItem.bind(window.localStorage);
	_origSetItem = window.localStorage.setItem.bind(window.localStorage);
	_origRemoveItem = window.localStorage.removeItem.bind(window.localStorage);

	window.localStorage.getItem = function(key) {
		if (TOKEN_KEYS.includes(key)) return window.sessionStorage.getItem(key);
		return _origGetItem(key);
	};
	window.localStorage.setItem = function(key, value) {
		if (TOKEN_KEYS.includes(key)) { window.sessionStorage.setItem(key, value); return; }
		return _origSetItem(key, value);
	};
	window.localStorage.removeItem = function(key) {
		if (TOKEN_KEYS.includes(key)) { window.sessionStorage.removeItem(key); }
		return _origRemoveItem(key);
	};
}

const getAppParams = () => {
	if (getAppParamValue("clear_access_token") === 'true') {
		sessionStore.removeItem('base44_access_token');
		sessionStore.removeItem('token');
		if (_origRemoveItem) {
			_origRemoveItem('base44_access_token');
			_origRemoveItem('token');
		}
	}

	// Handle URL token (e.g., after OAuth redirect)
	const urlParams = new URLSearchParams(isNode ? '' : window.location.search);
	const urlToken = urlParams.get('access_token');
	if (urlToken) {
		sessionStore.setItem('base44_access_token', urlToken);
		sessionStore.setItem('token', urlToken);
		urlParams.delete('access_token');
		if (!isNode) {
			const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}${window.location.hash}`;
			window.history.replaceState({}, document.title, newUrl);
		}
	}

	// Migrate old tokens from real localStorage (from before interception was installed)
	if (_origGetItem) {
		const oldToken = _origGetItem('base44_access_token') || _origGetItem('token');
		if (oldToken && !sessionStore.getItem('base44_access_token')) {
			sessionStore.setItem('base44_access_token', oldToken);
			sessionStore.setItem('token', oldToken);
		}
		// Always clean real localStorage
		_origRemoveItem('base44_access_token');
		_origRemoveItem('token');
	}

	// Read token from sessionStorage (cleared on browser close)
	const token = sessionStore.getItem('base44_access_token');

	return {
		appId: getAppParamValue("app_id", { defaultValue: import.meta.env.VITE_BASE44_APP_ID }),
		token,
		fromUrl: getAppParamValue("from_url", { defaultValue: window.location.href }),
		functionsVersion: getAppParamValue("functions_version", { defaultValue: import.meta.env.VITE_BASE44_FUNCTIONS_VERSION }),
		appBaseUrl: getAppParamValue("app_base_url", { defaultValue: import.meta.env.VITE_BASE44_APP_BASE_URL }),
	}
}


export const appParams = {
	...getAppParams()
}