import { BASE_PATH } from "../../paths";
import { type OidcClientSettings, User } from "oidc-client-ts";
import { getQueryParameter } from "../util/query.param.util";
import { configure } from "./cubingrf.ts";
import type { AuthContextProps } from "react-oidc-context";

export const STORAGE_MODE_KEY = "_oidc_login_mode";
export const OIDC_MODE_STAGING = "staging";

const NORMALIZED_BASE_PATH = BASE_PATH.replace(/\/$/, "");

export function isUsingStaging() {
    const normalizedPath = window.location.pathname.replace(/\/$/, "");

    if (normalizedPath === NORMALIZED_BASE_PATH) {
        localStorage.removeItem(STORAGE_MODE_KEY);
    }

    return (
        localStorage[STORAGE_MODE_KEY] === OIDC_MODE_STAGING ||
        getQueryParameter(OIDC_MODE_STAGING) === "true"
    );
}

interface CustomAuthState {
    returnSearch?: string;
}

export function loginWithMode(authContext: AuthContextProps) {
    if (isUsingStaging()) {
        localStorage[STORAGE_MODE_KEY] = OIDC_MODE_STAGING;
    }

    return authContext.signinRedirect({
        state: {
            returnSearch: window.location.search,
        } satisfies CustomAuthState,
    });
}

export function gotoPreLoginPath(user?: User) {
    localStorage.removeItem(STORAGE_MODE_KEY);

    const customState = user?.state as CustomAuthState | undefined;
    const restoredSearch = customState?.returnSearch ?? "";

    window.history.replaceState(
        {},
        document.title,
        window.location.origin + NORMALIZED_BASE_PATH + restoredSearch,
    );
}

export const getProviderOrigin = () => {
    if (isUsingStaging()) {
        return (
            import.meta.env.VITE_CUBINGRF_STAGING_ORIGIN ||
            "http://localhost:8000"
        );
    }

    return (
        import.meta.env.VITE_CUBINGRF_ORIGIN || "https://cubingrf.org"
    );
};

const getTnoodleAppId = () => {
    if (isUsingStaging()) {
        return import.meta.env.VITE_TNOODLE_STAGING_APP_ID || "tnoodle";
    }

    return import.meta.env.VITE_TNOODLE_APP_ID || "tnoodle";
};

configure({ serverUrl: getProviderOrigin() });

const oidcConfig = {
    authority: getProviderOrigin(),
    client_id: getTnoodleAppId(),
    redirect_uri: window.location.origin + NORMALIZED_BASE_PATH + "/oauth/wca",
    scope: "openid profile email manage_competitions",
} satisfies OidcClientSettings;

export default oidcConfig;
