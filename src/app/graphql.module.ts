import {HttpLink} from 'apollo-angular/http';
import {inject, NgModule} from '@angular/core';
import {HttpHeaders} from '@angular/common/http';
import {InMemoryCache} from '@apollo/client/core';
import {setContext} from '@apollo/client/link/context';
import {environment} from "../environments/environment";
import {provideApollo} from "apollo-angular";
import {GraphQLWsLink} from '@apollo/client/link/subscriptions';
import {createClient} from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';
import { split } from '@apollo/client/link/core';
import { ApolloLink } from '@apollo/client/link/core';
import { StorageService } from './services/storage.service';

const uri = environment.SERVER_URL + '/graphql/';
const wsUrl = environment.SERVER_WS_URL

@NgModule({
  providers: [
    provideApollo(() => {
      const httpLink = inject(HttpLink);
      const storageService = inject(StorageService);
      const authLink = setContext(() => {
        const token = storageService.get('currentClient');
        const headers = token
          ? new HttpHeaders().set('Authorization', `Bearer ${token}`)
          : new HttpHeaders();
        return { headers };
      });
      const wsLink = new GraphQLWsLink(
        createClient({
          url: wsUrl,
          connectionParams: () => {
            const token = storageService.get('currentClient');
            return token
              ? { token, Authorization: `Bearer ${token}` }
              : {};
          }
        })
      );
      const splitLink = split(
        ({ query }) => {
          const definition = getMainDefinition(query);
          return (
            definition.kind === 'OperationDefinition' &&
            definition.operation === 'subscription'
          );
        },
        wsLink,
        httpLink.create({ uri })
      );
      return {
        link: ApolloLink.from([authLink, splitLink]),
        cache: new InMemoryCache({
          addTypename: false
        }),
      };
    }),
  ],
})
export class GraphQLModule {
}
