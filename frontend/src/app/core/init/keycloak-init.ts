import { KeycloakService } from 'keycloak-angular';
import { environment } from '../../../environments/environment';

export function initializeKeycloak(keycloak: KeycloakService) {
  return () => {
    console.log('[Keycloak] Starting initialization...');
    const token = localStorage.getItem('kc_token');
    const refreshToken = localStorage.getItem('kc_refreshToken');
    const idToken = localStorage.getItem('kc_idToken');

    return keycloak.init({
      config: environment.keycloak,
      initOptions: {
        onLoad: 'check-sso',
        checkLoginIframe: false,
        pkceMethod: 'S256',
        token: token || undefined,
        refreshToken: refreshToken || undefined,
        idToken: idToken || undefined
      },
      enableBearerInterceptor: true,
      bearerPrefix: 'Bearer'
    })
      .then((authenticated) => {
        console.log('[Keycloak] Initialization SUCCESS. Authenticated:', authenticated);
        return authenticated;
      })
      .catch((err) => {
        console.error('[Keycloak] Initialization ERROR (App will still start):', err);
        return false; // Do not throw, allow the app to bootstrap
      });
  };
}
