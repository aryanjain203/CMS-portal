import { useState, useEffect } from 'react';
import SortableTree from '@nosferatu500/react-sortable-tree';
import FileExplorerTheme from '@nosferatu500/theme-file-explorer';
import CreateNewFolderIcon from '@mui/icons-material/SearchOutlined';

import { actionButton } from './NodeButton';
import { updateTitle, updateIcon, getNodeKey, emptyTree, filterTree } from './helper';
import './tree.scss';
import { PropTypes } from 'prop-types';
import { useSelector } from 'react-redux';

const NavTree = ({ treeData, updateTreeData, updateNewTypeNode, resetTablePagination, archivedTypeFn }) => {
    const userData = useSelector((state) => state.user);
    const { role = '' } = userData;
    const [navTreeData, setNavTreeData] = useState(treeData || emptyTree());
    // The tree actually rendered. When searching this holds the filtered subset so we
    // never overwrite `navTreeData` (the full source of truth) with a partial tree.
    const [displayTreeData, setDisplayTreeData] = useState(treeData || emptyTree());
    const [searchString, setSearchString] = useState('');
    const [searchFocusIndex, setSearchFocusIndex] = useState(0);

    const trimmedQuery = searchString.trim();
    const isSearching = trimmedQuery.length > 0;

    useEffect(() => {
        setNavTreeData(treeData);
    }, [treeData]);

    // Recompute the visible tree whenever the source data or the search query changes.
    useEffect(() => {
        setDisplayTreeData(isSearching ? filterTree(navTreeData, trimmedQuery) : navTreeData);
    }, [navTreeData, trimmedQuery, isSearching]);

    const updateFolderName = (treeData, isRequestForUpdate) => {
        setNavTreeData(treeData);
        if (isRequestForUpdate) {
            updateTreeData(treeData, isRequestForUpdate);
        }
    };

    const updateTreeDataFn = (treeData, isRequestForUpdate, isRequestForMoveNode) => {
        setNavTreeData(treeData);
        if (isRequestForUpdate) {
            updateTreeData(treeData, isRequestForUpdate, isRequestForMoveNode);
        }
    };

    const onTreeChange = (data) => {
        if (isSearching) {
            // While filtering, only let the user expand/collapse locally. Routing this to
            // the full tree would drop the filtered-out folders/types.
            setDisplayTreeData(data);
        } else {
            updateTreeDataFn(data);
        }
    };

    const updateNewTypeNodeFn = (data) => {
        updateNewTypeNode(data);
    };

    const customSearchMethod = ({ node, searchQuery }) => searchQuery && node.title.toLowerCase().indexOf(searchQuery.toLowerCase()) > -1;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 137px)', paddingBottom: '0px' }}>
            <div style={{ height: '90%' }}>
                <div className="nav_search_wrap">
                    <i>
                        <CreateNewFolderIcon />
                    </i>
                    <input
                        className="nav_search"
                        type="text"
                        placeholder="Search Configurations"
                        value={searchString}
                        onChange={(ev) => setSearchString(ev.target.value)}
                    />
                </div>
                {isSearching && displayTreeData.length === 0 ? <div className="nav_search_empty">No matching configurations</div> : null}
                <SortableTree
                    rowHeight={45}
                    theme={FileExplorerTheme}
                    treeData={displayTreeData}
                    searchQuery={searchString}
                    searchMethod={customSearchMethod}
                    className="sortableTreeClass"
                    canDrag={({ node }) => !isSearching && !node.dragDisabled}
                    canDrop={({ nextParent }) => !nextParent || nextParent.isDirectory}
                    onChange={onTreeChange}
                    onMoveNode={({ treeData }) => updateTreeDataFn(treeData, true, true)}
                    getNodeKey={getNodeKey}
                    searchFinishCallback={(matches) => {
                        setSearchFocusIndex(matches.length > 0 ? searchFocusIndex % matches.length : 0);
                    }}
                    generateNodeProps={(rowInfo) => ({
                        title: updateTitle(rowInfo, navTreeData, updateTreeDataFn, updateFolderName, resetTablePagination),
                        icons: updateIcon(rowInfo),
                        buttons:
                            role !== 'isEditor'
                                ? actionButton(rowInfo, navTreeData, updateTreeDataFn, updateNewTypeNodeFn, archivedTypeFn)
                                : []
                    })}
                />
            </div>
        </div>
    );
};

NavTree.propTypes = {
    treeData: PropTypes.array,
    updateTreeData: PropTypes.func.isRequired,
    updateNewTypeNode: PropTypes.func.isRequired,
    resetTablePagination: PropTypes.func
};

NavTree.defaultProps = {
    treeData: []
};

export default NavTree;
