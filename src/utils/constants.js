/* eslint-disable no-nested-ternary */
export const J_ID = 'j_id';
// Google Auth Configuration
export const GOOGLE_CLIENT_ID = '271664844498-cpdm187vqe2fb71gclmbqh6r2mjcf9k1.apps.googleusercontent.com';
const { NODE_ENV, REACT_APP_IS_STAGING } = process.env;

export const PUBLISHED = 'published';
export const DRAFTS = 'drafts';

const stagingServerUrlByHostname = () => {
    switch (window.location.hostname) {
        case 'jarvis-portal-stg.indiatimes.com':
            return 'https://jarvis-k8s-stg.indiatimes.com';
        case 'jarvis-portal-stg1.indiatimes.com':
            return 'https://jarvis-k8s-stg1.indiatimes.com';
        case 'jarvis-portal-stg2.indiatimes.com':
            return 'https://jarvis-k8s-stg2.indiatimes.com';
        case 'jarvis-portal-stg3.indiatimes.com':
            return 'https://jarvis-k8s-stg3.indiatimes.com';
        default:
            return 'https://jarvis-k8s-stg.indiatimes.com';
    }
};

export const FilterWarning =
    'Filters have been added to this type after the initial type creation. There might be existing instances which do not have filters. Please add filter to the existing instances if you want to use filters for queying. Instances without any filter, for a type which has filters, can only be queried using the search_in_self parameter. Check https://jarvis-docs.indiatimes.com for more details.';
export const JARVIS_SERVER_URL =
    NODE_ENV === 'development'
        ? 'https://jarvis-server.indiatimes.com:8444'
        : REACT_APP_IS_STAGING
        ? stagingServerUrlByHostname()
        : 'https://jarvis.indiatimes.com';

export const systemProperties = {
    INSTANCEID: 'instance',
    HASFILTERS: 'j_hasFilters',
    JSON_SCHEMA: 'j_json_schema',
    J_JSON: 'j_json',
    J_META: 'j_meta'
};

export const snackbarOptions = {
    autoHideDuration: 3000,
    anchorOrigin: {
        vertical: 'bottom',
        horizontal: 'right'
    }
};
