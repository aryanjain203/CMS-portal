/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/aria-role */
import ReactDiffViewer from 'react-diff-viewer';
import PropTypes from 'prop-types';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Backdrop from '@mui/material/Backdrop';
import CircularProgress from '@mui/material/CircularProgress';
import { createPortal } from 'react-dom';
import { DRAFTS, PUBLISHED } from 'utils/constants';
import { getTypeInstanceByFilters, getTypeInstanceById } from 'network/lib/typeInstance';

import { RightSidebarContext } from 'ui-component/atoms/context';
import DropDown from 'ui-component/atoms/DropDown';
import IconWithTooltip from '../IconWithTooltip';

import './instanceDiffChecker.scss';

const customStyles = {
    diffContainer: {
        borderRadius: '8px',
        border: '1px solid #d8dce8'
    },
    diffViewer: {
        width: '100%'
    },
    marker: {
        minWidth: 36
    },
    lineNumber: {
        minWidth: 36
    },
    contentText: {
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word'
    }
};

const isPlainObject = (value) => Object.prototype.toString.call(value) === '[object Object]';
const isEmailUser = (value = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((value || '').trim());
const isIpUser = (value = '') => /^(\d{1,3}\.)+\d{1,3}$/.test((value || '').trim());

const deepClone = (value) => JSON.parse(JSON.stringify(value || {}));

const collectJRefObjects = (node, parentKey = '', collected = []) => {
    if (Array.isArray(node)) {
        node.forEach((item) => collectJRefObjects(item, parentKey, collected));
        return collected;
    }

    if (!isPlainObject(node)) {
        return collected;
    }

    if (parentKey === 'j_ref' && node.client && node.type && node.id) {
        collected.push(node);
    }

    Object.keys(node).forEach((key) => collectJRefObjects(node[key], key, collected));
    return collected;
};

const extractInstanceList = (payload = {}) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.instances)) return payload.instances;
    return [];
};

const classifyUpdatedBy = (value = '') => {
    if (isEmailUser(value)) return 'email';
    if (isIpUser(value)) return 'ip';
    return 'token';
};

const getVersionLabel = (instance = {}, index = 0, actorName = '') => {
    const { id = '', j_updatedBy: updatedBy = '', j_updatedAt: updatedAt = '' } = instance || {};

    const userName = actorName || updatedBy || 'Unknown user';
    const formattedTime = updatedAt ? new Date(updatedAt).toLocaleString() : 'unknown time';

    return {
        value: id,
        displayName: index === 0 ? `${userName} (latest)` : `${userName} (${formattedTime})`
    };
};

const getVersionTimestamp = (instance = {}) => {
    const value = instance?.j_updatedAt || instance?.j_createdAt || instance?.updatedAt || instance?.createdAt || '';
    const time = value ? new Date(value).getTime() : 0;
    return Number.isNaN(time) ? 0 : time;
};

const sortVersionsByDateDesc = (versions = []) => [...versions].sort((a, b) => getVersionTimestamp(b) - getVersionTimestamp(a));

const getSelectionPayload = (env, versionList = [], selectedId = '') => {
    const sortedVersionList = sortVersionsByDateDesc(versionList);
    if (!sortedVersionList.length) {
        return { env, instance: {} };
    }

    const instanceToUse = selectedId
        ? sortedVersionList.find((item) => item.id === selectedId) || sortedVersionList[0]
        : sortedVersionList[0];
    return { env, instance: instanceToUse || {} };
};

const InstanceSelectionDropDowns = (props) => {
    const { draftVersionList, publishedVersionList, setSelection, defaultEnv, resolveUpdatedByLabel } = props;

    const [env, setEnv] = useState(defaultEnv);
    const [selectedList, setSelectedList] = useState(defaultEnv === DRAFTS ? draftVersionList : publishedVersionList);
    const [selectedInstanceId, setSelectedInstanceId] = useState(
        (defaultEnv === DRAFTS ? draftVersionList[0]?.id : publishedVersionList[0]?.id) || ''
    );
    const [resolvedActorNameByVersionId, setResolvedActorNameByVersionId] = useState({});

    useEffect(() => {
        const nextList = env === DRAFTS ? draftVersionList : publishedVersionList;
        const sortedNextList = sortVersionsByDateDesc(nextList);
        const selection = getSelectionPayload(env, sortedNextList);
        setSelectedList(sortedNextList);
        setSelectedInstanceId(selection.instance?.id || '');
        setSelection(selection);
    }, [env, draftVersionList, publishedVersionList, setSelection]);

    const onEnvSelect = (event) => {
        const { target: { value = '' } = {} } = event;
        setEnv(value);
    };

    const onVersionSelect = (event) => {
        const { target: { value = '' } = {} } = event;
        setSelectedInstanceId(value);
        setSelection(getSelectionPayload(env, selectedList, value));
    };

    useEffect(() => {
        let active = true;

        const resolveAllActors = async () => {
            if (!selectedList.length) {
                if (active) setResolvedActorNameByVersionId({});
                return;
            }

            const entries = await Promise.all(
                selectedList.map(async (instance) => [instance?.id, await resolveUpdatedByLabel(instance?.j_updatedBy || '')])
            );

            if (!active) return;

            const nextMap = {};
            entries.forEach(([id, actorName]) => {
                if (id) nextMap[id] = actorName;
            });
            setResolvedActorNameByVersionId(nextMap);
        };

        resolveAllActors();

        return () => {
            active = false;
        };
    }, [selectedList, resolveUpdatedByLabel]);

    const versionList = selectedList.length
        ? selectedList.map((instance, index) =>
              getVersionLabel(instance, index, resolvedActorNameByVersionId[instance?.id] || instance?.j_updatedBy || 'Unknown user')
          )
        : [{ value: '', displayName: 'No versions available' }];

    return (
        <div className="diff_dropdown_bar">
            <div className="dropdown_group">
                <div className="env_dropdown">
                    <DropDown
                        onChange={onEnvSelect}
                        selectedValue={env}
                        label="select Env"
                        list={[
                            { value: DRAFTS, displayName: DRAFTS },
                            { value: PUBLISHED, displayName: PUBLISHED }
                        ]}
                    />
                </div>
                <div className="instance_dropdown">
                    <DropDown
                        key={`${env}-${selectedInstanceId || 'none'}`}
                        onChange={onVersionSelect}
                        selectedValue={selectedInstanceId}
                        label="instanceList"
                        disableSort
                        list={versionList}
                    />
                </div>
            </div>
        </div>
    );
};

InstanceSelectionDropDowns.propTypes = {
    draftVersionList: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string
        })
    ),
    publishedVersionList: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string
        })
    ),
    setSelection: PropTypes.func,
    defaultEnv: PropTypes.string,
    resolveUpdatedByLabel: PropTypes.func
};

InstanceSelectionDropDowns.defaultProps = {
    draftVersionList: [],
    publishedVersionList: [],
    setSelection: () => {},
    defaultEnv: DRAFTS,
    resolveUpdatedByLabel: async (updatedBy = '') => updatedBy || 'Unknown user'
};

const InstanceDiffChecker = () => {
    const [open, setOpen] = useState(false);
    const [resolvingRefs, setResolvingRefs] = useState(false);
    const [leftActorLabel, setLeftActorLabel] = useState('');
    const [rightActorLabel, setRightActorLabel] = useState('');

    const rightSidebarContext = useContext(RightSidebarContext);
    const { draftVersionList = [], publishedVersionList = [] } = rightSidebarContext;

    const [leftSelection, setLeftSelection] = useState({ env: DRAFTS, instance: draftVersionList[0] || {} });
    const [rightSelection, setRightSelection] = useState({ env: PUBLISHED, instance: publishedVersionList[0] || {} });

    const [leftResolvedData, setLeftResolvedData] = useState({ j_meta: {}, j_json: {} });
    const [rightResolvedData, setRightResolvedData] = useState({ j_meta: {}, j_json: {} });

    const refDisplayNameCache = useRef(new Map());

    // Requested cache structures for updatedBy resolution
    const updatedByResolvedSet = useRef(new Set());
    const updatedByDisplayNameCache = useRef(new Map());
    const updatedByLookupInFlight = useRef(new Map());

    // One-time core/users loader and local lookup maps
    const coreUsersFetchInFlight = useRef(null);
    const coreUsersLoaded = useRef(false);
    const coreUsersByEmail = useRef(new Map());
    const coreUsersByToken = useRef(new Map());

    useEffect(() => {
        const rightEnv = publishedVersionList.length > 0 ? PUBLISHED : DRAFTS;
        const rightInstance = (rightEnv === PUBLISHED ? publishedVersionList : draftVersionList)[0] || {};
        setLeftSelection({ env: DRAFTS, instance: draftVersionList[0] || {} });
        setRightSelection({ env: rightEnv, instance: rightInstance });
    }, [draftVersionList, publishedVersionList]);

    const resolveRefDisplayName = useCallback(async ({ client, type, id }, env) => {
        const cacheKey = `${client}::${type}::${id}::${env}`;
        if (refDisplayNameCache.current.has(cacheKey)) {
            return refDisplayNameCache.current.get(cacheKey);
        }

        let displayName = '';
        try {
            const { data = {} } = await getTypeInstanceById(client, type, id, { db_env: env });
            displayName = data?.j_meta?.displayName || '';
        } catch {
            displayName = '';
        }

        if (!displayName && env !== DRAFTS) {
            try {
                const { data = {} } = await getTypeInstanceById(client, type, id, { db_env: DRAFTS });
                displayName = `${data?.j_meta?.displayName} (This Instance not Published )` || '(This Instance not Published )';
            } catch {
                displayName = '';
            }
        }

        const resolved = displayName || id;
        refDisplayNameCache.current.set(cacheKey, resolved);
        return resolved;
    }, []);

    const hydrateCoreUsersLookup = useCallback(async () => {
        if (coreUsersLoaded.current) return;

        if (coreUsersFetchInFlight.current) {
            await coreUsersFetchInFlight.current;
            return;
        }

        coreUsersFetchInFlight.current = (async () => {
            try {
                const { data = {} } = await getTypeInstanceByFilters('core', 'users', {
                    search_in_self: true,
                    db_env: DRAFTS
                });

                const users = extractInstanceList(data);
                users.forEach((userInstance = {}) => {
                    const displayName = userInstance?.j_meta?.displayName || '';
                    const email = (userInstance?.j_json?.email || '').trim();
                    const token = (userInstance?.j_json?.token || '').trim();

                    if (!displayName) return;
                    if (email) coreUsersByEmail.current.set(email, displayName);
                    if (token) coreUsersByToken.current.set(token, displayName);
                });
            } catch {
                // fallback to raw updatedBy when lookup fails
            } finally {
                coreUsersLoaded.current = true;
                coreUsersFetchInFlight.current = null;
            }
        })();

        await coreUsersFetchInFlight.current;
    }, []);

    const resolveUpdatedByLabel = useCallback(
        async (updatedByRaw = '') => {
            const updatedBy = (updatedByRaw || '').trim();
            if (!updatedBy) return 'Unknown user';

            const cacheKey = `core::users::${updatedBy}`;

            if (updatedByResolvedSet.current.has(cacheKey)) {
                return updatedByDisplayNameCache.current.get(cacheKey) || updatedBy;
            }

            if (updatedByLookupInFlight.current.has(cacheKey)) {
                return updatedByLookupInFlight.current.get(cacheKey);
            }

            const userType = classifyUpdatedBy(updatedBy);
            if (userType === 'email') {
                updatedByResolvedSet.current.add(cacheKey);
                updatedByDisplayNameCache.current.set(cacheKey, updatedBy);
                return updatedBy;
            }

            const lookupPromise = (async () => {
                try {
                    await hydrateCoreUsersLookup();

                    let displayName = '';
                    if (userType === 'token') {
                        displayName = coreUsersByToken.current.get(updatedBy) || '';
                    } else {
                        displayName = coreUsersByEmail.current.get(updatedBy) || '';
                    }

                    const resolved = displayName || updatedBy;
                    updatedByResolvedSet.current.add(cacheKey);
                    updatedByDisplayNameCache.current.set(cacheKey, resolved);
                    return resolved;
                } catch {
                    updatedByResolvedSet.current.add(cacheKey);
                    updatedByDisplayNameCache.current.set(cacheKey, updatedBy);
                    return updatedBy;
                } finally {
                    updatedByLookupInFlight.current.delete(cacheKey);
                }
            })();

            updatedByLookupInFlight.current.set(cacheKey, lookupPromise);
            return lookupPromise;
        },
        [hydrateCoreUsersLookup]
    );

    useEffect(() => {
        let active = true;
        const run = async () => {
            const label = await resolveUpdatedByLabel(leftSelection.instance?.j_updatedBy || '');
            if (active) setLeftActorLabel(label);
        };
        run();
        return () => {
            active = false;
        };
    }, [leftSelection, resolveUpdatedByLabel]);

    useEffect(() => {
        let active = true;
        const run = async () => {
            const label = await resolveUpdatedByLabel(rightSelection.instance?.j_updatedBy || '');
            if (active) setRightActorLabel(label);
        };
        run();
        return () => {
            active = false;
        };
    }, [rightSelection, resolveUpdatedByLabel]);

    const resolveVersionDataForDiff = useCallback(
        async (selection = {}) => {
            const { env = DRAFTS, instance = {} } = selection;
            const { j_meta = {}, j_json = {} } = instance || {};

            const normalized = {
                j_meta: deepClone(j_meta),
                j_json: deepClone(j_json)
            };

            const jRefObjects = collectJRefObjects(normalized.j_json);
            if (!jRefObjects.length) {
                return normalized;
            }

            const uniqueRefs = new Map();
            jRefObjects.forEach((jRefObject) => {
                const { client, type, id } = jRefObject;
                const key = `${client}::${type}::${id}`;
                if (!uniqueRefs.has(key)) {
                    uniqueRefs.set(key, { client, type, id });
                }
            });

            await Promise.all(
                Array.from(uniqueRefs.values()).map(async (ref) => {
                    const displayName = await resolveRefDisplayName(ref, env);
                    const key = `${ref.client}::${ref.type}::${ref.id}`;
                    uniqueRefs.set(key, { ...ref, displayName });
                })
            );

            jRefObjects.forEach((jRefObject) => {
                const key = `${jRefObject.client}::${jRefObject.type}::${jRefObject.id}`;
                const resolved = uniqueRefs.get(key);
                if (resolved?.displayName) {
                    jRefObject.id = resolved.displayName;
                }
            });

            return normalized;
        },
        [resolveRefDisplayName]
    );

    useEffect(() => {
        let active = true;

        const run = async () => {
            if (!open) return;

            setResolvingRefs(true);
            const [left, right] = await Promise.all([resolveVersionDataForDiff(leftSelection), resolveVersionDataForDiff(rightSelection)]);

            if (!active) return;

            setLeftResolvedData(left);
            setRightResolvedData(right);
            setResolvingRefs(false);
        };

        run();

        return () => {
            active = false;
        };
    }, [open, leftSelection, rightSelection, resolveVersionDataForDiff]);

    const hasAnyVersion = draftVersionList.length > 0 || publishedVersionList.length > 0;
    const rightDefaultEnv = publishedVersionList.length > 0 ? PUBLISHED : DRAFTS;

    const leftTitle = useMemo(() => {
        const versionLabel = getVersionLabel(leftSelection.instance, 0, leftActorLabel).displayName;
        return `${leftSelection.env.toUpperCase()} | ${versionLabel}`;
    }, [leftSelection, leftActorLabel]);

    const rightTitle = useMemo(() => {
        const versionLabel = getVersionLabel(rightSelection.instance, 0, rightActorLabel).displayName;
        return `${rightSelection.env.toUpperCase()} | ${versionLabel}`;
    }, [rightSelection, rightActorLabel]);

    if (!hasAnyVersion) {
        return null;
    }

    return (
        <div>
            <IconWithTooltip setOpen={setOpen} iconName="compare" TooltipMessage="compare instance versions" />
            {open &&
                createPortal(
                    <Backdrop sx={(theme) => ({ color: '#fff', zIndex: theme.zIndex.drawer + 1 })} open={open} onClick={() => {}}>
                        <div className="diff_container">
                            <span className="close_diff_dialog" onClick={() => setOpen(false)}>
                                Close(X)
                            </span>
                            <h4 className="title">Compare Instance Versions</h4>

                            <div className="dropown_group_container">
                                <InstanceSelectionDropDowns
                                    draftVersionList={draftVersionList}
                                    publishedVersionList={publishedVersionList}
                                    setSelection={setLeftSelection}
                                    defaultEnv={DRAFTS}
                                    resolveUpdatedByLabel={resolveUpdatedByLabel}
                                />
                                <InstanceSelectionDropDowns
                                    key={`right-${rightDefaultEnv}`}
                                    draftVersionList={draftVersionList}
                                    publishedVersionList={publishedVersionList}
                                    setSelection={setRightSelection}
                                    defaultEnv={rightDefaultEnv}
                                    resolveUpdatedByLabel={resolveUpdatedByLabel}
                                />
                            </div>

                            <div id="diff_viewer">
                                {resolvingRefs ? (
                                    <div className="diff_loader">
                                        <CircularProgress size={28} />
                                        <span>Resolving reference display names...</span>
                                    </div>
                                ) : (
                                    <ReactDiffViewer
                                        oldValue={JSON.stringify(leftResolvedData, null, 2)}
                                        newValue={JSON.stringify(rightResolvedData, null, 2)}
                                        leftTitle={leftTitle}
                                        rightTitle={rightTitle}
                                        splitView
                                        showDiffOnly={false}
                                        styles={customStyles}
                                    />
                                )}
                            </div>
                        </div>
                    </Backdrop>,
                    document.body
                )}
        </div>
    );
};

export default InstanceDiffChecker;
