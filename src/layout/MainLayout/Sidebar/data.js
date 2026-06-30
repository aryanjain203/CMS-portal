// icon: <span className='customize-icon' />,
// const TYPE = {
//     FOLDER: 'folder',
//     LEAF: 'leaf',
//     ROOT: 'root'
// };

const navigation = [
    {
        title: 'Affiliate',
        key: 'root',
        id: 'root_id',
        type: 'tree',
        className: 'root',
        children: [
            {
                title: 'Widgets Types',
                key: 'F1',
                type: 'folder',
                className: 'folder',
                parentKeyRef: ['root'],
                children: [
                    { title: 'Article_end', key: 'L1', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F1'], id: 'L1_id' },
                    { title: 'photostory_end', key: 'L12', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F1'], id: 'L1_id' },
                    { title: 'storylist', key: 'L13', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F1'], id: 'L1_id' }
                ],
                id: 'F1_id'
            },
            {
                title: 'Default Types',
                key: 'F2',
                type: 'folder',
                className: 'folder',
                parentKeyRef: ['root'],
                children: [{ title: 'L2', key: 'L2', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F2'], id: 'L2_id' }],
                id: 'F2_id'
            },
            {
                title: 'Data Amazon',
                key: 'F3',
                type: 'folder',
                className: 'folder',
                parentKeyRef: ['root'],
                children: [{ title: 'L3', key: 'L3', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F3'], id: 'L3_id' }],
                id: 'F3_id'
            },
            {
                title: 'F4',
                key: 'F4',
                type: 'folder',
                className: 'folder',
                parentKeyRef: ['root'],
                children: [{ title: 'L4', key: 'L4', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F3'], id: 'L4_id' }],
                id: 'F4_id'
            },
            {
                title: 'F5',
                key: 'F5',
                type: 'folder',
                className: 'folder',
                parentKeyRef: ['root'],
                children: [{ title: 'L5', key: 'L5', type: 'leaf', className: 'leaf', parentKeyRef: ['root', 'F5'], id: 'L5_id' }],
                id: 'F5_id'
            }
        ]
    }
];

// gDataArr = [{'title':'Affilate','key':'root','type':'root','className':'root','children':[{'title':'F3','key':'F3','type':'folder','className':'folder','parentKeyRef':['root','F1'],'children':[{'title':'F2','key':'F2','type':'folder','className':'folder','parentKeyRef':['root','F1','F3'],'children':[{'title':'F4','key':'F4','type':'folder','className':'folder','parentKeyRef':['root','F1','F3','F2'],'children':[{'title':'F5','key':'F5','type':'folder','className':'folder','parentKeyRef':['root','F1','F3','F2','F4'],'children':[{'title':'F1','key':'F1','type':'folder','className':'folder','parentKeyRef':['root'],'children':[{'title':'L1','key':'L1','type':'leaf','className':'leaf','parentKeyRef':['root','F3','F2','F4','F5','F1']},{'title':'L2','key':'L2','type':'leaf','className':'leaf','parentKeyRef':['root','F3','F2','F4','F5','F1']},{'title':'L3','key':'L3','type':'leaf','className':'leaf','parentKeyRef':['root','F3','F2','F4','F5','F1']},{'title':'L4','key':'L4','type':'leaf','className':'leaf','parentKeyRef':['root','F3','F2','F4','F5','F1']},{'title':'L5','key':'L5','type':'leaf','className':'leaf','parentKeyRef':['root','F3','F2','F4','F5','F1']}]}]}]}]}]}]}];

export default navigation;
