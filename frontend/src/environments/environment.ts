export const environment = {
    production: false,
    keycloak: {
        url: 'http://localhost:8084',
        realm: 'mon-app',
        clientId: 'angular-app'
    },
    apiUrl: 'http://localhost:8083/api',
    wsUrl: 'ws://localhost:8083/ws'
};
