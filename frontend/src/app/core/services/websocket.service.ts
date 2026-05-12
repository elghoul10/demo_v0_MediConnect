import { Injectable } from '@angular/core';
import { RxStomp, RxStompConfig } from '@stomp/rx-stomp';
import { BehaviorSubject, Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { KeycloakService } from 'keycloak-angular';

@Injectable({
    providedIn: 'root'
})
export class WebSocketService {
    private rxStomp: RxStomp = new RxStomp();
    private connectionState$ = new BehaviorSubject<boolean>(false);

    constructor(private keycloak: KeycloakService) { }

    async connect() {
        const token = await this.keycloak.getToken();

        const config: RxStompConfig = {
            brokerURL: environment.wsUrl,
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            heartbeatIncoming: 0,
            heartbeatOutgoing: 20000,
            reconnectDelay: 5000,
            debug: (msg: string) => console.log(new Date(), msg)
        };

        this.rxStomp.configure(config);
        this.rxStomp.activate();

        this.rxStomp.connected$.subscribe(() => {
            this.connectionState$.next(true);
        });
    }

    watchMessages(): Observable<any> {
        return this.rxStomp.watch('/user/queue/messages').pipe(
            map(message => JSON.parse(message.body))
        );
    }

    watchSentMessages(): Observable<any> {
        return this.rxStomp.watch('/user/queue/messages_sent').pipe(
            map(message => JSON.parse(message.body))
        );
    }

    watchTyping(): Observable<any> {
        return this.rxStomp.watch('/user/queue/typing').pipe(
            map(message => JSON.parse(message.body))
        );
    }

    sendMessage(recipientId: string, content: string) {
        this.rxStomp.publish({
            destination: '/app/send_message',
            body: JSON.stringify({ recipientId, content, type: 'TEXT' })
        });
    }

    sendTyping(recipientId: string) {
        this.rxStomp.publish({
            destination: '/app/typing',
            body: JSON.stringify({ recipientId })
        });
    }

    disconnect() {
        this.rxStomp.deactivate();
    }
}
