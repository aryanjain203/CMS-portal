const userResponse = {
    id: '6205115c79f8c010f8a0c05f',
    email: 'ayush@times.com',
    ssoid: 'ab2cb0fa8b38fa9bbda9e',
    preferences: { defaultNavigationPath: 'slots.article_end', defaultClient: 'affiliates' },
    roles: [
        {
            client: 'affiliates',
            clientDisplayName: 'Affiliates',
            permissions: {
                client: {
                    types: [{ action: 'add' }, { action: 'update', allowedTypes: [{ type: 'all', allowedFieldPaths: ['j_json.active'] }] }],
                    instances: [
                        {
                            action: 'update',
                            allowedTypes: [
                                { type: 'all', allowedFieldPaths: ['j_json.active'] },
                                { type: 'sale_nudge', allowedFieldPaths: ['all'] }
                            ]
                        },
                        { action: 'publish', allowedTypes: [{ type: 'sale_nudge' }, { type: 'article_end' }] },
                        { action: 'add', allowedTypes: [{ type: 'all' }] }
                    ]
                },
                core: {
                    instances: [
                        {
                            action: 'update',
                            allowedTypes: [
                                {
                                    type: 'client',
                                    allowedInstances: [{ client_id: 'client_affliates' }],
                                    allowedFieldPaths: ['j_json.navigation']
                                }
                            ]
                        },
                        { action: 'publish', allowedTypes: [{ type: 'client', allowedInstances: [{ client_id: 'client_affliates' }] }] }
                    ]
                }
            }
        }
    ]
};
export default userResponse;
