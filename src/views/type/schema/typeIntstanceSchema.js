const instanceSchema = {
    $schema: 'http://json-schema.org/draft-04/schema#',
    type: 'object',
    properties: {
        type: {
            type: 'string'
        },
        config: {
            type: 'object',
            properties: {
                layout: {
                    type: 'string'
                },
                cardLayout: {
                    type: 'string'
                },
                logo: {
                    type: 'object',
                    properties: {
                        text: {
                            type: 'string'
                        },
                        imageURL: {
                            type: 'string'
                        }
                    },
                    required: ['text', 'imageURL']
                },
                ga: {
                    type: 'object',
                    properties: {
                        category: {
                            type: 'string'
                        },
                        action: {
                            type: 'string'
                        },
                        label: {
                            type: 'string'
                        }
                    },
                    required: ['category', 'action']
                },
                randomizeData: {
                    type: 'boolean'
                }
            },
            required: ['layout', 'cardLayout', 'logo', 'ga', 'randomizeData']
        },
        data: {
            type: 'object',
            properties: {
                heading: {
                    type: 'object',
                    properties: {
                        text: {
                            type: 'string'
                        }
                    },
                    required: ['text']
                },
                linkoutTarget: {
                    type: 'string'
                },
                items: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            categoryName: {
                                type: 'string'
                            },
                            categoryURL: {
                                type: 'string'
                            },
                            dealOffer1: {
                                type: 'string'
                            },
                            dealOffer2: {
                                type: 'string'
                            },
                            imageURL: {
                                type: 'string'
                            },
                            logoURL: {
                                type: 'string',
                                enum: ['https://static.toiimg.com/photo/82605472.cms']
                            }
                        },
                        required: ['categoryName', 'categoryURL', 'dealOffer1', 'dealOffer2', 'imageURL', 'logoURL']
                    }
                }
            },
            required: ['heading', 'linkoutTarget', 'items']
        }
    },
    required: ['type', 'config', 'data']
};

export default instanceSchema;
