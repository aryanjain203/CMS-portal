/* eslint-disable no-unused-expressions */
import { Link } from 'react-router-dom';
import { removeNodeAtPath, changeNodeAtPath } from '@nosferatu500/react-sortable-tree';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckIcon from '@mui/icons-material/Check';
import mongoDBObjectIDGenerator from 'utils/mongodb-objectid-generator';
import CreateNewFolderIcon from '@mui/icons-material/InsertDriveFileOutlined';

export const getNodeKey = ({ node }) => node.id;

//  In case Tree is Empty
export const emptyTree = () => [
    {
        title: 'Configuration', // Name of folder/File
        edit: false, // For Addiing Input box on Tree Node
        isDirectory: true, // Check for Folder or File
        id: mongoDBObjectIDGenerator(), // ID
        expanded: false, // For Expanded the Folder
        // removeFileButton: true, // To Remove  File button
        removeCancelButton: true, // To Deleting Empty Tree Node
        children: [] // in Case Noode has child
    }
];

// Filter the tree for the sidebar search so that only folders/types relevant to
// the query stay visible:
//   - a type (leaf) is kept when its title matches
//   - a folder is kept when its own name matches (with all of its types) OR when
//     any type inside it matches (with only the matching types). Kept folders are
//     auto-expanded so the matches are visible.
// Returns a brand new tree (original nodes are never mutated).
export const filterTree = (nodes = [], query = '') => {
    const lowerQuery = query.trim().toLowerCase();
    if (!lowerQuery) return nodes;

    const matchTitle = (node) => (node.title || '').toLowerCase().indexOf(lowerQuery) > -1;

    const filterNodes = (nodeList = []) =>
        nodeList.reduce((acc, node) => {
            const isMatch = matchTitle(node);

            if (node.isDirectory) {
                const filteredChildren = filterNodes(node.children);
                if (isMatch) {
                    // Folder name matches: show the folder with all of its types.
                    acc.push({ ...node, expanded: true });
                } else if (filteredChildren.length > 0) {
                    // A type inside this folder matches: show the folder with only the matches.
                    acc.push({ ...node, children: filteredChildren, expanded: true });
                }
            } else if (isMatch) {
                acc.push({ ...node });
            }

            return acc;
        }, []);

    return filterNodes(nodes);
};

// To Change any Props on Tree Node (Folder/File)
export const changeNode = (navTreeData, rowInfo, key, value) => {
    const data = changeNodeAtPath({
        treeData: navTreeData,
        path: rowInfo.path,
        getNodeKey,
        newNode: { ...rowInfo.node, [key]: value }
    });

    return data;
};
// To Remove Tree Node (Folder/File)
export const deleteNode = (rowInfo, navTreeData) => {
    const data = removeNodeAtPath({
        treeData: navTreeData,
        path: rowInfo.path,
        getNodeKey
    });

    return data;
};

// To Update Tree Node (Folder/File) title
export const updateTitle = (rowInfo, navTreeData, updateTreeDataFn, updateFolderName, resetTablePagination) =>
    rowInfo.node.edit ? (
        <>
            <input
                style={{ fontSize: '1.1rem', width: '100px' }}
                onBlur={(event) => {
                    const inputValue = event.target.value;
                    const name = inputValue.trim();
                    name.length > 0
                        ? updateTreeDataFn(changeNode(navTreeData, rowInfo, 'title', name))
                        : updateTreeDataFn(deleteNode(rowInfo, navTreeData));
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        if (rowInfo.node.title) {
                            updateFolderName(changeNode(navTreeData, rowInfo, 'edit', false), true);
                        }
                    }
                }}
            />
            <CheckIcon
                onClick={() => {
                    if (rowInfo.node.title) {
                        updateFolderName(changeNode(navTreeData, rowInfo, 'edit', false), true);
                    }
                }}
            />
            {rowInfo.node.removeCancelButton ? null : (
                <CancelIcon onClick={() => updateTreeDataFn(deleteNode(rowInfo, navTreeData), true)} />
            )}
        </>
    ) : (
        <>
            {rowInfo.node.isDirectory ? (
                rowInfo.node.title
            ) : (
                <Link to={rowInfo.node.id} onClick={resetTablePagination} title={rowInfo.node.title}>
                    {rowInfo.node.title}
                </Link>
            )}
        </>
    );

// To Update Tree Node (Folder/File) pre icon
// Todo OOnly works with Theme \ Currently theme has Some error
export const updateIcon = (rowInfo) => (rowInfo.node.isDirectory ? [] : [<CreateNewFolderIcon />]);
