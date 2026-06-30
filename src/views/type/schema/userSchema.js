// default schema is draf-07
// $schema: 'https://json-schema.org/draft-07/schema',

const userSchema = {
    type: 'object',
    properties: {
        email: {
            type: 'string'
        },
        ssoid: {
            type: 'string'
        },
        portalPreferences: {
            type: 'object',
            properties: {
                defaults: {
                    type: 'object',
                    properties: {
                        navigationPath: {
                            type: 'string'
                        },
                        client: {
                            type: 'string'
                        }
                    }
                }
            }
        },
        roles: {
            type: 'array',
            items: [
                {
                    type: 'object',
                    properties: {
                        client: {
                            type: 'object',
                            properties: {
                                j_ref: {
                                    type: 'object',
                                    properties: {
                                        client: {
                                            type: 'string'
                                        },
                                        type: {
                                            type: 'string'
                                        },
                                        refID: {
                                            type: 'string'
                                        }
                                    },
                                    required: ['refID']
                                }
                            }
                        },
                        permissions: {
                            type: 'object',
                            properties: {
                                self: {
                                    type: 'object',
                                    properties: {
                                        types: {
                                            type: 'object',
                                            properties: {
                                                actions: {
                                                    type: 'object',
                                                    properties: {
                                                        create: {
                                                            type: 'string'
                                                        },
                                                        delete: {
                                                            type: 'array',
                                                            items: [
                                                                {
                                                                    type: 'string'
                                                                },
                                                                {
                                                                    type: 'string'
                                                                }
                                                            ]
                                                        },
                                                        publish: {
                                                            type: 'string'
                                                        },
                                                        update: {
                                                            type: 'object',
                                                            properties: {
                                                                allowedTypes: {
                                                                    type: 'array',
                                                                    items: [
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedFieldPaths: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'string'
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        }
                                                                    ]
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        },
                                        configs: {
                                            type: 'object',
                                            properties: {
                                                actions: {
                                                    type: 'object',
                                                    properties: {
                                                        update: {
                                                            type: 'object',
                                                            properties: {
                                                                allowedTypes: {
                                                                    type: 'array',
                                                                    items: [
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedFieldPaths: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'string'
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        },
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedFieldPaths: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'string'
                                                                                        }
                                                                                    ]
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                platform: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                website: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                pageName: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        },
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                id: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        }
                                                                    ]
                                                                }
                                                            }
                                                        },
                                                        publish: {
                                                            type: 'object',
                                                            properties: {
                                                                allowedTypes: {
                                                                    type: 'array',
                                                                    items: [
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                platform: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                website: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                pageName: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        },
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                id: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        },
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'string'
                                                                                }
                                                                            }
                                                                        }
                                                                    ]
                                                                }
                                                            }
                                                        },
                                                        create: {
                                                            type: 'array',
                                                            items: [
                                                                {
                                                                    type: 'string'
                                                                },
                                                                {
                                                                    type: 'string'
                                                                }
                                                            ]
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                },
                                core: {
                                    type: 'object',
                                    properties: {
                                        configs: {
                                            type: 'object',
                                            properties: {
                                                actions: {
                                                    type: 'object',
                                                    properties: {
                                                        update: {
                                                            type: 'object',
                                                            properties: {
                                                                allowedTypes: {
                                                                    type: 'array',
                                                                    items: [
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedFieldPaths: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'string'
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        },
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedFieldPaths: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'string'
                                                                                        }
                                                                                    ]
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                platform: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                website: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                pageName: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        },
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                id: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            }
                                                                        }
                                                                    ]
                                                                }
                                                            }
                                                        },
                                                        publish: {
                                                            type: 'object',
                                                            properties: {
                                                                allowedTypes: {
                                                                    type: 'array',
                                                                    items: [
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'array',
                                                                                    items: [
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                platform: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                website: {
                                                                                                    type: 'string'
                                                                                                },
                                                                                                pageName: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        },
                                                                                        {
                                                                                            type: 'object',
                                                                                            properties: {
                                                                                                id: {
                                                                                                    type: 'string'
                                                                                                }
                                                                                            }
                                                                                        }
                                                                                    ]
                                                                                }
                                                                            },
                                                                            required: ['type', 'allowedInstances']
                                                                        },
                                                                        {
                                                                            type: 'object',
                                                                            properties: {
                                                                                type: {
                                                                                    type: 'string'
                                                                                },
                                                                                allowedInstances: {
                                                                                    type: 'string'
                                                                                }
                                                                            }
                                                                        }
                                                                    ]
                                                                }
                                                            }
                                                        },
                                                        create: {
                                                            type: 'array',
                                                            items: [
                                                                {
                                                                    type: 'string'
                                                                },
                                                                {
                                                                    type: 'string'
                                                                }
                                                            ]
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            ]
        }
    }
};
export default userSchema;
