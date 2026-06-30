const schemaOfTypCreation = {
    title: 'Create a Type',
    type: 'object',
    required: ['typeName'],
    properties: {
        typeName: {
            type: 'string',
            title: 'Type Name'
        },
        fields: {
            type: 'array',
            title: 'Create Fields',
            items: {
                type: 'object',
                required: ['name'],
                properties: {
                    name: {
                        type: 'string',
                        title: 'Name'
                    },
                    type: {
                        type: 'string',
                        enum: ['string', 'number', 'boolean', 'GA', 'object'], // db
                        title: 'Type'
                    },
                    valdiationRule: {
                        type: 'boolean',
                        title: 'ValdiationRule',
                        default: false
                    }
                }
            }
        }
    }
};
export default schemaOfTypCreation;
